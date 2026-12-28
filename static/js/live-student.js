
const APP_ID = "2a78ae17625c45779d8ad958fde6d235";
const token  = null;

const params      = new URLSearchParams(window.location.search);
const roomId      = params.get('room');
const studentName = params.get('name') || 'Student';
if (!roomId) window.location = 'live.html';

document.getElementById('room-label').textContent     = roomId;
document.getElementById('my-name-header').textContent = studentName;
document.getElementById('my-name-badge').textContent  = studentName;
document.getElementById('self-label').textContent     = studentName;

// ── State ──────────────────────────────────────────────────────────────────
const uid = 'student-' + Math.floor(Math.random() * 100000);
let client, channel;
let pc = null;           // single RTCPeerConnection to teacher
let localStream = null;  // student's cam+mic stream
let cameraOn = false, micOn = false;
let forcedMicOff = false, forcedCamOff = false;
let handRaised = false;
let mediaRequested = false; // prevent double getUserMedia

const servers = { iceServers: [{ urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] }] };

// ── Toast ──────────────────────────────────────────────────────────────────
function showToast(msg, ms = 2500) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), ms);
}
function setStatus(msg) { document.getElementById('connect-status').textContent = msg; }

// ── Init ───────────────────────────────────────────────────────────────────
async function init() {
    setStatus('Connecting to signaling server…');
    try {
        client = await AgoraRTM.createInstance(APP_ID);
        await client.login({ uid, token });
        channel = client.createChannel(roomId);
        await channel.join();
        client.on('MessageFromPeer', handleMessage);
        setStatus('Waiting for teacher stream…');
        showToast('✅ Joined — waiting for teacher…');
    } catch (err) {
        showToast(`⚠️ ${err.message}`, 6000);
        setStatus('Connection failed');
    }
}

// ── Messages from teacher ──────────────────────────────────────────────────
async function handleMessage(message, fromId) {
    const data = JSON.parse(message.text);

    if (data.type === 'offer')     { await handleOffer(fromId, data.offer); }
    if (data.type === 'candidate') { pc?.addIceCandidate(data.candidate).catch(() => {}); }
    if (data.type === 'session-ended') {
        document.getElementById('ended-overlay').classList.add('show');
        document.getElementById('controls').style.display = 'none';
    }
    if (data.type === 'screen-share') {
        document.getElementById('screen-pill').classList.toggle('visible', data.active);
        if (data.active) showToast('🖥️ Teacher is sharing their screen');
    }
    if (data.type === 'pdf-share') {
        document.getElementById('pdf-pill').classList.toggle('visible', data.active);
        if (data.active) showToast(`📄 Teacher shared: ${data.fileName || 'a PDF'}`);
    }
    if (data.type === 'mute-cmd') { applyMuteCommand(data.target, data.muted); }
}

// ── Handle offer from teacher ──────────────────────────────────────────────
async function handleOffer(teacherId, offer) {
    // Ensure we have a local stream with both tracks (muted) before answering,
    // so the SDP includes sendrecv transceivers and the teacher sees our tracks.
    if (!mediaRequested) {
        await requestMedia();
    }

    pc?.close();
    pc = new RTCPeerConnection(servers);

    // ── Send our local tracks to teacher ──────────────────────────────────
    if (localStream) {
        localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
    } else {
        // No media access — still add recvonly transceivers so we receive teacher
        pc.addTransceiver('audio', { direction: 'recvonly' });
        pc.addTransceiver('video', { direction: 'recvonly' });
    }

    // ── Receive teacher stream ─────────────────────────────────────────────
    const remoteStream = new MediaStream();
    document.getElementById('teacher-video').srcObject = remoteStream;
    pc.ontrack = e => e.streams[0].getTracks().forEach(t => remoteStream.addTrack(t));

    pc.onicecandidate = e => { if (e.candidate) sendMsg(teacherId, { type: 'candidate', candidate: e.candidate }); };

    pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
            document.getElementById('connecting-overlay').classList.add('hidden');
            showToast('🎓 Session connected!');
            sendMsg(teacherId, { type: 'student-info', name: studentName });
        }
        if (pc.connectionState === 'failed') showToast('⚠️ Connection lost — refresh to reconnect', 5000);
    };

    await pc.setRemoteDescription(offer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    sendMsg(teacherId, { type: 'answer', answer });

    window._teacherId = teacherId;
}

// ── Request camera + mic (tracks start DISABLED — student controls them) ───
async function requestMedia() {
    if (mediaRequested) return;
    mediaRequested = true;
    try {
        localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        document.getElementById('self-video').srcObject = localStream;
        // All tracks off until the student explicitly enables them
        localStream.getTracks().forEach(t => { t.enabled = false; });
    } catch (err) {
        showToast(`⚠️ Camera/mic blocked: ${err.message}`, 5000);
        localStream = null;
        mediaRequested = false; // allow retry
    }
}

// ── Toggle camera ─────────────────────────────────────────────────────────
async function toggleCamera() {
    if (forcedCamOff) { showToast('🚫 Teacher has disabled your camera'); return; }

    if (!mediaRequested) {
        await requestMedia();
        if (!localStream) return;
    }

    cameraOn = !cameraOn;
    const track = localStream?.getVideoTracks()[0];
    if (track) track.enabled = cameraOn;

    const btn = document.getElementById('cam-btn');
    btn.textContent = cameraOn ? '📷' : '🚫';
    btn.classList.toggle('off', !cameraOn);
    document.getElementById('self-video-wrap').classList.toggle('visible', cameraOn);
    showToast(cameraOn ? '📷 Camera on' : '🚫 Camera off');
}

// ── Toggle mic ────────────────────────────────────────────────────────────
async function toggleMic() {
    if (forcedMicOff) { showToast('🔇 Teacher has muted your mic'); return; }

    if (!mediaRequested) {
        await requestMedia();
        if (!localStream) return;
    }

    micOn = !micOn;
    const track = localStream?.getAudioTracks()[0];
    if (track) track.enabled = micOn;

    const btn = document.getElementById('mic-btn');
    btn.textContent = micOn ? '🎙' : '🔇';
    btn.classList.toggle('off', !micOn);
    showToast(micOn ? '🎙 Mic on' : '🔇 Mic muted');
}

// ── Teacher mute command ──────────────────────────────────────────────────
function applyMuteCommand(target, muted) {
    if (target === 'mic') {
        forcedMicOff = muted;
        const track = localStream?.getAudioTracks()[0];
        if (track) track.enabled = !muted;
        const btn = document.getElementById('mic-btn');
        btn.textContent = muted ? '🔇' : (micOn ? '🎙' : '🔇');
        btn.classList.toggle('forced-off', muted);
        btn.title = muted ? 'Muted by teacher' : 'Toggle Mic';
        showBanner(muted ? '🔇 Teacher muted your microphone' : null);
        showToast(muted ? '🔇 Teacher muted your mic' : '🎙 Teacher unmuted your mic', 3500);
    }
    if (target === 'camera') {
        forcedCamOff = muted;
        const track = localStream?.getVideoTracks()[0];
        if (track) track.enabled = !muted;
        const btn = document.getElementById('cam-btn');
        btn.textContent = muted ? '🚫' : (cameraOn ? '📷' : '🚫');
        btn.classList.toggle('forced-off', muted);
        btn.title = muted ? 'Camera off by teacher' : 'Toggle Camera';
        document.getElementById('self-video-wrap').classList.toggle('visible', cameraOn && !muted);
        showToast(muted ? '🚫 Teacher turned off your camera' : '📷 Teacher turned on your camera', 3500);
    }
}

function showBanner(msg) {
    const b = document.getElementById('muted-banner');
    if (msg) { b.textContent = msg; b.classList.add('show'); }
    else { b.classList.remove('show'); }
}

// ── Hand raise ────────────────────────────────────────────────────────────
function toggleHand() {
    handRaised = !handRaised;
    document.getElementById('hand-btn').classList.toggle('raised', handRaised);
    if (window._teacherId) sendMsg(window._teacherId, { type: 'hand-raise', raised: handRaised, name: studentName });
    showToast(handRaised ? '✋ Hand raised' : '👇 Hand lowered');
}

// ── Leave ─────────────────────────────────────────────────────────────────
async function leaveSession() {
    if (window._teacherId && handRaised) sendMsg(window._teacherId, { type: 'hand-raise', raised: false });
    localStream?.getTracks().forEach(t => t.stop());
    pc?.close();
    try { await channel?.leave(); } catch(e) {}
    try { await client?.logout(); } catch(e) {}
    window.location = 'live.html';
}

function sendMsg(to, data) { client.sendMessageToPeer({ text: JSON.stringify(data) }, to).catch(() => {}); }

window.addEventListener('beforeunload', leaveSession);
init();
