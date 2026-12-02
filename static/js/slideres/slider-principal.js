/* =========================================================
   NUBIA HERO SLIDER
   Slider + Scroll Parallax + Touch + Teclado
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    /* =====================================================
       ELEMENTOS
       ===================================================== */

    const nubiaHeroSlider =
        document.getElementById("nubiaHeroSlider");

    if (!nubiaHeroSlider) {
        return;
    }

    const nubiaHeroTrack =
        nubiaHeroSlider.querySelector(".nubiaHeroTrack");

    const nubiaHeroSlides =
        nubiaHeroSlider.querySelectorAll(".nubiaHeroSlide");

    const nubiaHeroPuntos =
        nubiaHeroSlider.querySelectorAll(".nubiaHeroPunto");

    const nubiaHeroAnterior =
        document.getElementById("nubiaHeroAnterior");

    const nubiaHeroSiguiente =
        document.getElementById("nubiaHeroSiguiente");


    /* =====================================================
       CONFIGURACIÓN
       ===================================================== */

    let nubiaHeroActual = 0;

    const nubiaHeroTotal =
        nubiaHeroSlides.length;

    let nubiaHeroIntervalo = null;

    let nubiaHeroMouseDentro = false;

    let nubiaHeroTouchInicio = 0;

    let nubiaHeroScrollAnimando = false;


    /* =====================================================
       CAMBIAR SLIDE
       ===================================================== */

    function nubiaHeroIrA(indice) {

        /* Volver al último */
        if (indice < 0) {
            indice = nubiaHeroTotal - 1;
        }

        /* Volver al primero */
        if (indice >= nubiaHeroTotal) {
            indice = 0;
        }

        nubiaHeroActual = indice;


        /* ================================================
           MOVER SLIDER
           ================================================ */

        nubiaHeroTrack.style.transform =
            `translateX(-${nubiaHeroActual * 100}%)`;


        /* ================================================
           ACTIVAR SLIDE
           ================================================ */

        nubiaHeroSlides.forEach(function (slide, i) {

            slide.classList.toggle(
                "nubiaHeroSlide--activo",
                i === nubiaHeroActual
            );

        });


        /* ================================================
           ACTIVAR PUNTO
           ================================================ */

        nubiaHeroPuntos.forEach(function (punto, i) {

            punto.classList.toggle(
                "nubiaHeroPunto--activo",
                i === nubiaHeroActual
            );

        });

    }


    /* =====================================================
       SIGUIENTE
       ===================================================== */

    if (nubiaHeroSiguiente) {

        nubiaHeroSiguiente.addEventListener(
            "click",
            function () {

                nubiaHeroIrA(
                    nubiaHeroActual + 1
                );

                nubiaHeroReiniciarAutomatico();

            }
        );

    }


    /* =====================================================
       ANTERIOR
       ===================================================== */

    if (nubiaHeroAnterior) {

        nubiaHeroAnterior.addEventListener(
            "click",
            function () {

                nubiaHeroIrA(
                    nubiaHeroActual - 1
                );

                nubiaHeroReiniciarAutomatico();

            }
        );

    }


    /* =====================================================
       INDICADORES
       ===================================================== */

    nubiaHeroPuntos.forEach(function (punto) {

        punto.addEventListener(
            "click",
            function () {

                const indice =
                    Number(
                        punto.getAttribute(
                            "data-nubia-slide"
                        )
                    );

                nubiaHeroIrA(indice);

                nubiaHeroReiniciarAutomatico();

            }
        );

    });


    /* =====================================================
       SLIDER AUTOMÁTICO
       ===================================================== */

    function nubiaHeroIniciarAutomatico() {

        clearInterval(
            nubiaHeroIntervalo
        );

        nubiaHeroIntervalo =
            setInterval(function () {

                /*
                 * No cambiar automáticamente
                 * si el mouse está encima.
                 */

                if (!nubiaHeroMouseDentro) {

                    nubiaHeroIrA(
                        nubiaHeroActual + 1
                    );

                }

            }, 6000);

    }


    /* =====================================================
       REINICIAR AUTOMÁTICO
       ===================================================== */

    function nubiaHeroReiniciarAutomatico() {

        clearInterval(
            nubiaHeroIntervalo
        );

        nubiaHeroIniciarAutomatico();

    }


    /* =====================================================
       MOUSE ENTRANDO
       ===================================================== */

    nubiaHeroSlider.addEventListener(
        "mouseenter",
        function () {

            nubiaHeroMouseDentro = true;

            clearInterval(
                nubiaHeroIntervalo
            );

        }
    );


    /* =====================================================
       MOUSE SALIENDO
       ===================================================== */

    nubiaHeroSlider.addEventListener(
        "mouseleave",
        function () {

            nubiaHeroMouseDentro = false;

            nubiaHeroIniciarAutomatico();

        }
    );


    /* =====================================================
       TECLADO
       ===================================================== */

    document.addEventListener(
        "keydown",
        function (evento) {

            if (evento.key === "ArrowRight") {

                nubiaHeroIrA(
                    nubiaHeroActual + 1
                );

                nubiaHeroReiniciarAutomatico();

            }


            if (evento.key === "ArrowLeft") {

                nubiaHeroIrA(
                    nubiaHeroActual - 1
                );

                nubiaHeroReiniciarAutomatico();

            }

        }
    );


    /* =====================================================
       TOUCH - INICIO
       ===================================================== */

    nubiaHeroSlider.addEventListener(
        "touchstart",
        function (evento) {

            nubiaHeroTouchInicio =
                evento.touches[0].clientX;

        },
        {
            passive: true
        }
    );


    /* =====================================================
       TOUCH - FINAL
       ===================================================== */

    nubiaHeroSlider.addEventListener(
        "touchend",
        function (evento) {

            const nubiaHeroTouchFinal =
                evento.changedTouches[0].clientX;

            const nubiaHeroDiferencia =
                nubiaHeroTouchInicio -
                nubiaHeroTouchFinal;


            /* Deslizar izquierda */

            if (nubiaHeroDiferencia > 50) {

                nubiaHeroIrA(
                    nubiaHeroActual + 1
                );

                nubiaHeroReiniciarAutomatico();

            }


            /* Deslizar derecha */

            if (nubiaHeroDiferencia < -50) {

                nubiaHeroIrA(
                    nubiaHeroActual - 1
                );

                nubiaHeroReiniciarAutomatico();

            }

        },
        {
            passive: true
        }
    );


    /* =====================================================
       PARALLAX AL HACER SCROLL
       =====================================================

       Cuando bajas por la página:

       PRODUCTO  → ←
       CELESTE   → ← ←
       ROSA      → ← ← ←

       Cada elemento tiene una velocidad diferente.
       ===================================================== */

    function nubiaHeroActualizarScroll() {

        const rect =
            nubiaHeroSlider.getBoundingClientRect();

        const ventana =
            window.innerHeight;


        /*
         * Calculamos la posición del slider
         * respecto a la pantalla.
         */

        const centroSlider =
            rect.top + (rect.height / 2);

        const centroVentana =
            ventana / 2;


        /*
         * Distancia respecto al centro.
         *
         * Positivo = debajo
         * Negativo = arriba
         */

        const distancia =
            centroSlider - centroVentana;


        /*
         * Convertimos la distancia
         * en movimiento horizontal.
         *
         * Mientras haces scroll hacia abajo,
         * se mueve hacia la izquierda.
         */

        let movimiento =
            -distancia * 0.15;


        /*
         * Limitamos el movimiento
         * para que nunca se vaya demasiado.
         */

        movimiento =
            Math.max(
                -130,
                Math.min(130, movimiento)
            );


        /*
         * Enviamos el valor al CSS.
         */

        nubiaHeroSlider.style.setProperty(
            "--nubiaScrollX",
            `${movimiento}px`
        );

    }


    /* =====================================================
       SCROLL OPTIMIZADO
       ===================================================== */

    function nubiaHeroScroll() {

        if (!nubiaHeroScrollAnimando) {

            window.requestAnimationFrame(
                function () {

                    nubiaHeroActualizarScroll();

                    nubiaHeroScrollAnimando = false;

                }
            );

            nubiaHeroScrollAnimando = true;

        }

    }


    /* =====================================================
       EVENTO SCROLL
       ===================================================== */

    window.addEventListener(
        "scroll",
        nubiaHeroScroll,
        {
            passive: true
        }
    );


    /* =====================================================
       ACTUALIZAR AL CARGAR
       ===================================================== */

    nubiaHeroActualizarScroll();


    /* =====================================================
       INICIAR SLIDER
       ===================================================== */

    nubiaHeroIrA(0);

    nubiaHeroIniciarAutomatico();

});