document.getElementById('start-btn').addEventListener('click', async () => {
    const status = document.getElementById('status');
    status.textContent = "Analyse en cours...";

    // Vérification du contexte sécurisé pour le HTTP
    if (!window.isSecureContext && window.location.hostname !== 'localhost') {
        console.warn("Attention : Le navigateur risque de bloquer le GPS/Caméra en HTTP sur le réseau local.");
        status.textContent = "Erreur : HTTP non sécurisé détecté.";
    }

    try {
        // 1. Obtenir la position GPS
        navigator.geolocation.getCurrentPosition(async (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            // 2. Accéder à la caméra
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            const video = document.getElementById('video');
            video.srcObject = stream;
            video.onloadedmetadata = () => {
                const canvas = document.getElementById('canvas');
                const context = canvas.getContext('2d');
                
                setTimeout(async () => {
                    context.drawImage(video, 0, 0, canvas.width, canvas.height);
                    
                    canvas.toBlob(async (blob) => {
                        const formData = new FormData();
                        formData.append('latitude', lat.toString());
                        formData.append('longitude', lon.toString());
                        formData.append('camera_image', blob, 'capture.jpg');

                        // Déterminer l'IP du serveur automatiquement
                        const serverIP = window.location.hostname;
                        const serverURL = `http://${serverIP}:8000/capture`;

                        try {
                            const response = await fetch(serverURL, {
                                method: 'POST',
                                body: formData
                            });
                            const result = await response.json();
                            status.textContent = "Analyse terminée avec succès.";
                            console.log(result);
                        } catch (err) {
                            status.textContent = "Erreur : Impossible de joindre le serveur FastAPI.";
                            console.error("Détails de l'erreur réseau :", err);
                        }

                        stream.getTracks().forEach(track => track.stop());
                    }, 'image/jpeg');
                }, 1000);
            };
        }, (err) => {
            status.textContent = `Erreur GPS (${err.code}): ${err.message}`;
        }, { enableHighAccuracy: true, timeout: 5000 });
    } catch (err) {
        status.textContent = "Erreur : " + err.message;
        console.error(err);
    }
});