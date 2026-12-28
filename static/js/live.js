
    function switchTab(role) {
        document.querySelectorAll('.role-tab').forEach((t, i) => {
            t.classList.toggle('active', (i === 0 && role === 'teacher') || (i === 1 && role === 'student'));
        });
        document.getElementById('teacher-panel').classList.toggle('active', role === 'teacher');
        document.getElementById('student-panel').classList.toggle('active', role === 'student');
    }

    function startSession() {
        const name = document.getElementById('teacher-name').value.trim();
        const session = document.getElementById('session-name').value.trim();
        if (!name) {
            shake('teacher-name');
            return;
        }
        const roomId = 'class-' + Math.random().toString(36).substr(2, 8);
        const sessionLabel = session || 'Live Session';
        window.location = `live-teacher.html?room=${encodeURIComponent(roomId)}&name=${encodeURIComponent(name)}&session=${encodeURIComponent(sessionLabel)}`;
    }

    function joinAsStudent() {
        const name = document.getElementById('student-name').value.trim();
        let roomId = document.getElementById('room-input').value.trim();
        if (!name) { shake('student-name'); return; }
        if (!roomId) { shake('room-input'); return; }

        // Support pasting a full URL
        try {
            const url = new URL(roomId);
            roomId = url.searchParams.get('room') || roomId;
        } catch(e) {}

        window.location = `live-student.html?room=${encodeURIComponent(roomId)}&name=${encodeURIComponent(name)}`;
    }

    function shake(id) {
        const el = document.getElementById(id);
        el.style.borderColor = '#ef4444';
        el.style.animation = 'shake 0.4s';
        el.focus();
        setTimeout(() => {
            el.style.borderColor = '';
            el.style.animation = '';
        }, 1400);
    }

    // Allow Enter key
    document.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        const teacherActive = document.getElementById('teacher-panel').classList.contains('active');
        if (teacherActive) startSession(); else joinAsStudent();
    });
