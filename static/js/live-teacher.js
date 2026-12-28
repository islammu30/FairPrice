
// ─── Config ────────────────────────────────────────────────────────────────
const APP_ID = "2a78ae17625c45779d8ad958fde6d235";
const token  = null;

// ─── URL Params ────────────────────────────────────────────────────────────
const params      = new URLSearchParams(window.location.search);
const roomId      = params.get('room');
const teacherName = params.get('name') || 'Teacher';
const sessionName = params.get('session') || 'Live Session';

if (!roomId) window.location = 'live.html';

document.getElementById('session-label').textContent  = sessionName;
document.getElementById('teacher-name-label').textContent = teacherName;

const studentURL = `${window.location.origin}${window.location.pathname.replace('live-teacher.html','live-student.html')}?room=${encodeURIComponent(roomId)}`;
document.getElementById('share-url').value = studentURL;

// ─── State ─────────────────────────────────────────────────────────────────
const uid = 'teacher-' + String(Math.floor(Math.random() * 10000));
let client, channel;
let localStream;
let screenStream = null;
let cameraOn = true, micOn = true, screenSharing = false;

// peers map: memberId → { pc, name, handRaised, micMuted, camMuted, remoteStream }
const peers = {};

const servers = {
    iceServers: [
        { urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] }
    ]
};

// ─── PDF State ─────────────────────────────────────────────────────────────
let pdfDoc = null, pdfPage = 1, pdfRendering = false;
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

// ─── Toast ─────────────────────────────────────────────────────────────────
function showToast(msg, duration = 2500) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), duration);
}

// ─── Init ──────────────────────────────────────────────────────────────────
async function init() {
    try {
        localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        document.getElementById('local-video').srcObject = localStream;
    } catch (err) {
        showToast(`⚠️ Camera/mic: ${err.message}`, 5000);
    }

    try {
        client  = await AgoraRTM.createInstance(APP_ID);
        await client.login({ uid, token });

        channel = client.createChannel(roomId);
        await channel.join();

        channel.on('MemberJoined', handleStudentJoined);
        channel.on('MemberLeft',   handleStudentLeft);
        client.on('MessageFromPeer', handleMessage);

        showToast('✅ Session started — share the link!');
    } catch (err) {
        showToast(`⚠️ Connection error: ${err.message}`, 5000);
    }
}

// ─── Student joins channel ─────────────────────────────────────────────────
async function handleStudentJoined(memberId) {
    await createPeerConnectionForStudent(memberId);
    const offer = await peers[memberId].pc.createOffer();
    await peers[memberId].pc.setLocalDescription(offer);
    sendMsg(memberId, { type: 'offer', offer });
}

// ─── Student leaves ────────────────────────────────────────────────────────
function handleStudentLeft(memberId) {
    if (peers[memberId]) {
        peers[memberId].pc?.close();
        delete peers[memberId];
    }
    removeStudentFromUI(memberId);
    removeStudentTile(memberId);
    updateCounts();
    showToast('👋 A student has left');
}

// ─── Messages from students ────────────────────────────────────────────────
async function handleMessage(message, memberId) {
    const data = JSON.parse(message.text);

    if (data.type === 'answer') {
        if (peers[memberId]?.pc && !peers[memberId].pc.currentRemoteDescription) {
            await peers[memberId].pc.setRemoteDescription(data.answer);
        }
    }

    if (data.type === 'candidate') {
        peers[memberId]?.pc?.addIceCandidate(data.candidate).catch(() => {});
    }

    if (data.type === 'student-info') {
        if (!peers[memberId]) peers[memberId] = { name: data.name || memberId, handRaised: false, pc: null, micMuted: false, camMuted: false };
        else peers[memberId].name = data.name || memberId;
        renderStudentList();
    }

    if (data.type === 'hand-raise') {
        if (peers[memberId]) {
            peers[memberId].handRaised = data.raised;
            renderStudentList();
            updateCounts();
            if (data.raised) showToast(`✋ ${peers[memberId].name || 'A student'} raised their hand`);
        }
    }
}

// ─── WebRTC: create one peer connection per student ────────────────────────
async function createPeerConnectionForStudent(memberId) {
    const pc = new RTCPeerConnection(servers);

    if (!peers[memberId]) {
        peers[memberId] = { pc, name: memberId, handRaised: false, micMuted: false, camMuted: false, remoteStream: null };
    } else {
        peers[memberId].pc = pc;
    }

    // Send local tracks to student
    if (localStream) {
        localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
    }

    // Receive student's stream
    const remoteStream = new MediaStream();
    peers[memberId].remoteStream = remoteStream;

    pc.ontrack = event => {
        event.streams[0].getTracks().forEach(track => {
            // Avoid adding duplicate tracks
            if (!remoteStream.getTrackById(track.id)) remoteStream.addTrack(track);
        });
        // Only show tile once a video track arrives and has actual content
        if (event.track.kind === 'video') {
            addOrUpdateStudentTile(memberId, remoteStream);
        }
    };

    pc.onicecandidate = event => {
        if (event.candidate) sendMsg(memberId, { type: 'candidate', candidate: event.candidate });
    };

    pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
            updateCounts();
            renderStudentList();
            document.getElementById('share-overlay').classList.add('hidden');
        }
    };
}

// ─── Student video strip ───────────────────────────────────────────────────
function addOrUpdateStudentTile(memberId, stream) {
    const strip = document.getElementById('student-streams');
    let tile = document.getElementById(`tile-${memberId}`);

    if (!tile) {
        tile = document.createElement('div');
        tile.className = 'student-stream-tile';
        tile.id = `tile-${memberId}`;

        const video = document.createElement('video');
        video.autoplay = true;
        video.playsinline = true;
        video.muted = false; // teacher hears the student
        video.id = `tile-video-${memberId}`;
        // Assign stream now; also re-assign on loadedmetadata in case it fires late
        video.srcObject = stream;
        video.onloadedmetadata = () => video.play().catch(() => {});

        const noVideo = document.createElement('div');
        noVideo.id = `tile-novideo-${memberId}`;
        noVideo.style.cssText = 'display:none;width:100%;min-height:90px;align-items:center;justify-content:center;font-size:28px;';
        noVideo.textContent = '📷';

        const label = document.createElement('div');
        label.className = 'tile-label';
        label.innerHTML = `
            <span class="tile-name">${escHtml(peers[memberId]?.name || memberId)}</span>
            <div class="tile-controls">
                <button class="tile-ctrl" id="tile-mic-${memberId}" onclick="toggleStudentMic('${memberId}')" title="Mute mic">🎙</button>
                <button class="tile-ctrl" id="tile-cam-${memberId}" onclick="toggleStudentCam('${memberId}')" title="Mute camera">📷</button>
            </div>
        `;

        tile.appendChild(noVideo);
        tile.appendChild(video);
        tile.appendChild(label);
        strip.appendChild(tile);
    } else {
        // Tile exists — update srcObject in case stream reference changed
        const video = document.getElementById(`tile-video-${memberId}`);
        if (video && video.srcObject !== stream) {
            video.srcObject = stream;
            video.play().catch(() => {});
        }
    }

    // Show/hide based on whether there's a live video track
    const videoEl = document.getElementById(`tile-video-${memberId}`);
    const noVideoEl = document.getElementById(`tile-novideo-${memberId}`);
    const hasVideoTrack = stream.getVideoTracks().some(t => t.enabled && t.readyState === 'live');
    if (videoEl) videoEl.style.display = hasVideoTrack ? 'block' : 'none';
    if (noVideoEl) noVideoEl.style.display = hasVideoTrack ? 'none' : 'flex';
}

function removeStudentTile(memberId) {
    const tile = document.getElementById(`tile-${memberId}`);
    if (tile) tile.remove();
}

// ─── Teacher mutes a student's mic/cam ────────────────────────────────────
function toggleStudentMic(memberId) {
    if (!peers[memberId]) return;
    peers[memberId].micMuted = !peers[memberId].micMuted;
    const muted = peers[memberId].micMuted;
    sendMsg(memberId, { type: 'mute-cmd', target: 'mic', muted });
    const btn = document.getElementById(`tile-mic-${memberId}`);
    if (btn) {
        btn.textContent = muted ? '🔇' : '🎙';
        btn.classList.toggle('muted', muted);
        btn.title = muted ? 'Unmute mic' : 'Mute mic';
    }
    // Also update sidebar button
    const sideBtn = document.getElementById(`side-mic-${memberId}`);
    if (sideBtn) {
        sideBtn.textContent = (muted ? '🔇' : '🎙') + ' Mic';
        sideBtn.classList.toggle('active-mute', muted);
    }
    showToast(muted ? `🔇 Muted ${peers[memberId].name}'s mic` : `🎙 Unmuted ${peers[memberId].name}'s mic`);
}

function toggleStudentCam(memberId) {
    if (!peers[memberId]) return;
    peers[memberId].camMuted = !peers[memberId].camMuted;
    const muted = peers[memberId].camMuted;
    sendMsg(memberId, { type: 'mute-cmd', target: 'camera', muted });
    const btn = document.getElementById(`tile-cam-${memberId}`);
    if (btn) {
        btn.textContent = muted ? '🚫' : '📷';
        btn.classList.toggle('muted', muted);
        btn.title = muted ? 'Unmute camera' : 'Mute camera';
    }
    const sideBtn = document.getElementById(`side-cam-${memberId}`);
    if (sideBtn) {
        sideBtn.textContent = (muted ? '🚫' : '📷') + ' Cam';
        sideBtn.classList.toggle('active-mute', muted);
    }
    showToast(muted ? `🚫 Turned off ${peers[memberId].name}'s camera` : `📷 Turned on ${peers[memberId].name}'s camera`);
}

// ─── Helper: send signaling message ───────────────────────────────────────
function sendMsg(memberId, data) {
    client.sendMessageToPeer({ text: JSON.stringify(data) }, memberId).catch(() => {});
}

// ─── UI: Student List ──────────────────────────────────────────────────────
function renderStudentList() {
    const list = document.getElementById('student-list');
    const emptyMsg = document.getElementById('empty-msg');
    const studentIds = Object.keys(peers);

    if (studentIds.length === 0) {
        emptyMsg.style.display = '';
        list.querySelectorAll('.student-item').forEach(el => el.remove());
        return;
    }

    emptyMsg.style.display = 'none';
    list.querySelectorAll('.student-item').forEach(el => el.remove());

    studentIds.forEach(memberId => {
        const p = peers[memberId];
        const item = document.createElement('div');
        item.className = 'student-item';
        item.id = `student-${memberId}`;

        const initial = (p.name || '?')[0].toUpperCase();
        item.innerHTML = `
            <div class="student-main">
                <div class="student-avatar">${initial}</div>
                <div class="student-name">${escHtml(p.name || memberId)}</div>
                <div class="hand-icon ${p.handRaised ? 'raised' : ''}">✋</div>
            </div>
            <div class="student-mute-row">
                <button class="mute-btn ${p.micMuted ? 'active-mute' : ''}" id="side-mic-${memberId}" onclick="toggleStudentMic('${memberId}')">
                    ${p.micMuted ? '🔇' : '🎙'} Mic
                </button>
                <button class="mute-btn ${p.camMuted ? 'active-mute' : ''}" id="side-cam-${memberId}" onclick="toggleStudentCam('${memberId}')">
                    ${p.camMuted ? '🚫' : '📷'} Cam
                </button>
            </div>
        `;
        list.appendChild(item);
    });
}

function removeStudentFromUI(memberId) {
    const el = document.getElementById(`student-${memberId}`);
    if (el) el.remove();
    delete peers[memberId];
    renderStudentList();
}

function updateCounts() {
    const count = Object.keys(peers).length;
    document.getElementById('student-num').textContent = count;
    const handsUp = Object.values(peers).filter(p => p.handRaised).length;
    document.getElementById('hand-num').textContent = handsUp;
    document.getElementById('hand-count').classList.toggle('visible', handsUp > 0);
}

function scrollToHands() {
    const firstHand = document.querySelector('.hand-icon.raised');
    if (firstHand) firstHand.closest('.student-item').scrollIntoView({ behavior: 'smooth' });
}

function escHtml(str) {
    return str.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}

// ─── Teacher Camera / Mic ──────────────────────────────────────────────────
function toggleCamera() {
    const track = localStream?.getTracks().find(t => t.kind === 'video');
    if (!track) { showToast('⚠️ No camera found'); return; }
    cameraOn = !cameraOn;
    track.enabled = cameraOn;
    const btn = document.getElementById('cam-btn');
    btn.textContent = cameraOn ? '📷' : '🚫';
    btn.classList.toggle('off', !cameraOn);
    showToast(cameraOn ? 'Camera on' : 'Camera off');
}

function toggleMic() {
    const track = localStream?.getTracks().find(t => t.kind === 'audio');
    if (!track) { showToast('⚠️ No microphone found'); return; }
    micOn = !micOn;
    track.enabled = micOn;
    const btn = document.getElementById('mic-btn');
    btn.textContent = micOn ? '🎙' : '🔇';
    btn.classList.toggle('off', !micOn);
    showToast(micOn ? 'Mic on' : 'Mic muted');
}

// ─── Screen Share ──────────────────────────────────────────────────────────
async function toggleScreenShare() {
    if (screenSharing) {
        stopScreenShare();
        return;
    }

    try {
        screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
        document.getElementById('screen-video').srcObject = screenStream;
        document.getElementById('screen-overlay').classList.add('active');
        document.getElementById('screen-btn').classList.add('active');
        screenSharing = true;

        // Replace video track in all peer connections
        const screenVideoTrack = screenStream.getVideoTracks()[0];
        Object.values(peers).forEach(p => {
            if (!p.pc) return;
            const sender = p.pc.getSenders().find(s => s.track?.kind === 'video');
            if (sender) sender.replaceTrack(screenVideoTrack);
        });

        // Notify students
        Object.keys(peers).forEach(id => sendMsg(id, { type: 'screen-share', active: true }));

        screenStream.getVideoTracks()[0].onended = () => stopScreenShare();
        showToast('🖥️ Screen sharing started');
    } catch (err) {
        if (err.name !== 'NotAllowedError') showToast(`⚠️ ${err.message}`, 4000);
    }
}

function stopScreenShare() {
    screenStream?.getTracks().forEach(t => t.stop());
    screenStream = null;
    document.getElementById('screen-overlay').classList.remove('active');
    document.getElementById('screen-btn').classList.remove('active');
    screenSharing = false;

    // Restore camera track
    const camTrack = localStream?.getVideoTracks()[0];
    if (camTrack) {
        Object.values(peers).forEach(p => {
            if (!p.pc) return;
            const sender = p.pc.getSenders().find(s => s.track?.kind === 'video');
            if (sender) sender.replaceTrack(camTrack);
        });
    }

    Object.keys(peers).forEach(id => sendMsg(id, { type: 'screen-share', active: false }));
    showToast('🖥️ Screen sharing stopped');
}

// ─── PDF Share ─────────────────────────────────────────────────────────────
function triggerPdfUpload() {
    document.getElementById('pdf-file-input').click();
}

async function loadPdf(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async function(e) {
        const typedArray = new Uint8Array(e.target.result);
        try {
            pdfDoc = await pdfjsLib.getDocument(typedArray).promise;
            pdfPage = 1;
            document.getElementById('pdf-name').textContent = file.name;
            document.getElementById('pdf-overlay').classList.add('active');
            document.getElementById('pdf-btn').classList.add('active');
            await renderPdfPage();
            showToast(`📄 PDF loaded: ${file.name}`);

            // Notify students to show PDF view indicator
            Object.keys(peers).forEach(id => sendMsg(id, { type: 'pdf-share', active: true, fileName: file.name }));
        } catch(err) {
            showToast(`⚠️ Could not load PDF: ${err.message}`, 4000);
        }
    };
    reader.readAsArrayBuffer(file);
    event.target.value = '';
}

async function renderPdfPage() {
    if (!pdfDoc || pdfRendering) return;
    pdfRendering = true;
    const page = await pdfDoc.getPage(pdfPage);
    const canvas = document.getElementById('pdf-canvas');
    const ctx = canvas.getContext('2d');
    const viewport = page.getViewport({ scale: 1.4 });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: ctx, viewport }).promise;
    document.getElementById('pdf-page-info').textContent = `${pdfPage} / ${pdfDoc.numPages}`;
    pdfRendering = false;
}

function pdfNextPage() {
    if (!pdfDoc || pdfPage >= pdfDoc.numPages) return;
    pdfPage++;
    renderPdfPage();
}

function pdfPrevPage() {
    if (!pdfDoc || pdfPage <= 1) return;
    pdfPage--;
    renderPdfPage();
}

function closePdf() {
    pdfDoc = null;
    document.getElementById('pdf-overlay').classList.remove('active');
    document.getElementById('pdf-btn').classList.remove('active');
    Object.keys(peers).forEach(id => sendMsg(id, { type: 'pdf-share', active: false }));
    showToast('📄 PDF closed');
}

// ─── End Session ───────────────────────────────────────────────────────────
async function endSession() {
    const studentIds = Object.keys(peers);
    for (const id of studentIds) {
        sendMsg(id, { type: 'session-ended' });
        peers[id].pc?.close();
    }
    screenStream?.getTracks().forEach(t => t.stop());
    try { await channel?.leave(); } catch(e) {}
    try { await client?.logout(); } catch(e) {}
    localStream?.getTracks().forEach(t => t.stop());
    window.location = 'live.html';
}

function copyShareLink() {
    const url = document.getElementById('share-url').value;
    navigator.clipboard.writeText(url)
        .then(() => showToast('🔗 Invite link copied!'))
        .catch(() => {
            const el = document.getElementById('share-url');
            el.select();
            document.execCommand('copy');
            showToast('🔗 Invite link copied!');
        });
}

window.addEventListener('beforeunload', endSession);
init();
