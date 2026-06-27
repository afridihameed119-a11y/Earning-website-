/**
 * HAMEED ULLAH EARN - Custom Javascript Suite
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Theme Management (Dark & Light Mode)
    const themeToggle = document.getElementById('theme-toggle');
    const currentTheme = localStorage.getItem('theme') || 'dark';
    
    document.documentElement.setAttribute('data-theme', currentTheme);
    updateThemeIcon(currentTheme);

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const nowTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', nowTheme);
            localStorage.setItem('theme', nowTheme);
            updateThemeIcon(nowTheme);
        });
    }

    function updateThemeIcon(theme) {
        const icon = document.querySelector('#theme-toggle i');
        if (!icon) return;
        if (theme === 'light') {
            icon.className = 'fas fa-moon';
        } else {
            icon.className = 'fas fa-sun';
        }
    }

    // 2. Clipboard Link Copier
    window.copyReferralLink = function(elementId) {
        const copyText = document.getElementById(elementId);
        if (!copyText) return;
        
        copyText.select();
        copyText.setSelectionRange(0, 99999); // For mobile devices
        
        navigator.clipboard.writeText(copyText.value)
            .then(() => {
                const copyBtn = document.getElementById('copy-btn');
                if (copyBtn) {
                    const originalHTML = copyBtn.innerHTML;
                    copyBtn.innerHTML = '<i class="fas fa-check"></i> Copied!';
                    copyBtn.classList.remove('btn-outline-warning');
                    copyBtn.classList.add('btn-success');
                    setTimeout(() => {
                        copyBtn.innerHTML = originalHTML;
                        copyBtn.classList.remove('btn-success');
                        copyBtn.classList.add('btn-outline-warning');
                    }, 2000);
                }
            })
            .catch(err => {
                alert('Could not copy link. Manual copy required.');
            });
    };

    // 3. Lucky Spin Simulation Wheel
    const spinWheel = document.getElementById('spin-wheel');
    const spinBtn = document.getElementById('spin-btn');
    if (spinWheel && spinBtn) {
        spinBtn.addEventListener('click', () => {
            spinBtn.disabled = true;
            
            // Random degrees (at least 5 full spins + randomized angle)
            const randomRotation = 1800 + Math.floor(Math.random() * 360);
            spinWheel.style.transform = `rotate(${randomRotation}deg)`;

            setTimeout(() => {
                // Determine sector won
                const normalizedAngle = randomRotation % 360;
                // Conic sectors
                let rewardText = "Rs. 2.00";
                if (normalizedAngle >= 0 && normalizedAngle < 60) rewardText = "Rs. 100.00 Jackpot!";
                else if (normalizedAngle >= 60 && normalizedAngle < 120) rewardText = "Rs. 25.00";
                else if (normalizedAngle >= 120 && normalizedAngle < 180) rewardText = "Rs. 10.00";
                else if (normalizedAngle >= 180 && normalizedAngle < 240) rewardText = "Rs. 5.00";
                else if (normalizedAngle >= 240 && normalizedAngle < 300) rewardText = "Rs. 2.00";
                else rewardText = "Rs. 0.50";

                // Trigger server post if active session, otherwise demo alert
                const form = document.getElementById('spin-form');
                if (form) {
                    form.submit();
                } else {
                    alert(`Congratulations! The Wheel Stopped at: ${rewardText}!`);
                    spinBtn.disabled = false;
                }
            }, 5000); // Wait for transit duration
        });
    }
});
