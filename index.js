document.addEventListener('DOMContentLoaded', () => {

    // SOBRE
    const overlay = document.getElementById("envelopeOverlay");
    if (overlay) {
        const isMobile = window.matchMedia("(max-width: 768px)").matches;
        const alreadyOpened = sessionStorage.getItem("weddingEnvelopeOpened") === "true";

        // Si es ordenador o ya se abrió en esta sesión/pestaña, no se muestra
        if (!isMobile || alreadyOpened) {
            overlay.classList.add("is-hidden");
        } else {
            // Bloquea el scroll mientras el sobre está cerrado
            document.documentElement.classList.add("envelope-locked");
            document.body.classList.add("envelope-locked");

            const openEnvelope = () => {
                if (overlay.classList.contains("is-opening")) return;

                overlay.classList.add("is-opening");
                sessionStorage.setItem("weddingEnvelopeOpened", "true");

                const unlockScroll = () => {
                    overlay.classList.add("is-hidden");
                    overlay.style.display = "none";
                    document.documentElement.classList.remove("envelope-locked");
                    document.body.classList.remove("envelope-locked");
                    document.documentElement.style.overflow = "";
                    document.body.style.overflow = "";
                };

                // Libera el scroll y retira el overlay al terminar la animación (con respaldo por temporizador)
                overlay.addEventListener(
                    "transitionend",
                    (event) => {
                        if (event.target === overlay) {
                            unlockScroll();
                        }
                    },
                    { once: true }
                );

                setTimeout(unlockScroll, 1250);
            };

            overlay.addEventListener("click", openEnvelope);
            overlay.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openEnvelope();
                }
            });
        }
    }

    // --- CUENTA ATRÁS ---
    const weddingDate = new Date('2027-06-12T17:30:00').getTime();

    function updateCountdown() {
        const now = new Date().getTime();
        const gap = weddingDate - now;

        const daysEl = document.getElementById('days');
        const hoursEl = document.getElementById('hours');
        const minutesEl = document.getElementById('minutes');
        const secondsEl = document.getElementById('seconds');

        if (gap <= 0) {
            if (daysEl && hoursEl && minutesEl && secondsEl) {
                daysEl.innerText = '00';
                hoursEl.innerText = '00';
                minutesEl.innerText = '00';
                secondsEl.innerText = '00';
            }
            return;
        }

        const second = 1000;
        const minute = second * 60;
        const hour = minute * 60;
        const day = hour * 24;

        const d = Math.floor(gap / day);
        const h = Math.floor((gap % day) / hour);
        const m = Math.floor((gap % hour) / minute);
        const s = Math.floor((gap % minute) / second);

        if (daysEl && hoursEl && minutesEl && secondsEl) {
            daysEl.innerText = d < 10 ? '0' + d : d;
            hoursEl.innerText = h < 10 ? '0' + h : h;
            minutesEl.innerText = m < 10 ? '0' + m : m;
            secondsEl.innerText = s < 10 ? '0' + s : s;
        }
    }

    setInterval(updateCountdown, 1000);
    updateCountdown();

    // --- FORMULARIO RSVP ---
    const rsvpForm = document.getElementById('rsvpForm');
    const formSuccess = document.getElementById('formSuccess');

    if (rsvpForm) {
        const submitBtn = rsvpForm.querySelector('button[type="submit"]');

        rsvpForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const condicionesMarcadas = Array.from(
                document.querySelectorAll('input[name="condiciones"]:checked')
            ).map(cb => cb.value);

            const payload = {
                nombre: document.getElementById('nombre').value.trim(),
                asistencia: document.getElementById('asistencia').value,
                menu: condicionesMarcadas.join(', ')
            };

            if (submitBtn) submitBtn.disabled = true;

            try {
                const response = await fetch('/api/rsvp', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) {
                    throw new Error('Error en la respuesta del servidor');
                }

                rsvpForm.reset();
                if (formSuccess) {
                    formSuccess.textContent = '¡Gracias por confirmar! Hemos registrado tu respuesta.';
                    formSuccess.classList.remove('hidden');
                    setTimeout(() => {
                        formSuccess.classList.add('hidden');
                    }, 5000);
                }
            } catch (error) {
                if (formSuccess) {
                    formSuccess.textContent = 'No se pudo guardar tu confirmación. Inténtalo de nuevo.';
                    formSuccess.classList.remove('hidden');
                }
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    // --- MENÚ HAMBURGUESA CON QUERYS ---
    const menuToggle = document.querySelector('.menu-toggle');
    const navLinks = document.querySelector('.nav-links');

    if (menuToggle && navLinks) {
        menuToggle.addEventListener('click', () => {
            navLinks.classList.toggle('active');
        });
    }
});

// --- COPIAR IBAN / BIZUM ---
function copiarTexto(elementId, btn) {
    const elemento = document.getElementById(elementId);
    if (!elemento) return;

    const texto = elemento.innerText.trim();
    const contenidoOriginal = btn.innerHTML;

    const mostrarConfirmacion = () => {
        btn.innerHTML = '<i class="fa-solid fa-check"></i> ¡Copiado!';
        setTimeout(() => {
            btn.innerHTML = contenidoOriginal;
        }, 2000);
    };

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(texto).then(mostrarConfirmacion);
    } else {
        // Alternativa por si abres el HTML directamente desde archivo local (file://)
        const textArea = document.createElement('textarea');
        textArea.value = texto;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        mostrarConfirmacion();
    }
}