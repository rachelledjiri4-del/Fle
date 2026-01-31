// Configuration Firebase
const firebaseConfig = {
    apiKey: "AIzaSyDwaX8mT0dze3AWY15mQMfbcuAolzCCvvI",
    authDomain: "flex-421be.firebaseapp.com",
    projectId: "flex-421be",
    storageBucket: "flex-421be.firebasestorage.app",
    messagingSenderId: "836521847175",
    appId: "1:836521847175:web:e85e459dde8c58975b8b22",
    measurementId: "G-WMVHCZ6Z7N"
};

// Initialiser Firebase IMMÉDIATEMENT (pas besoin d'attendre DOMContentLoaded)
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// Variables globales
let userData = {};
let isRegistering = false;

// =============================================
// DÉMARRAGE ULTRA RAPIDE
// =============================================

// Exécuter le code dès que possible
(function() {
    console.log('⚡ Page inscription - Démarrage rapide');
    
    // Masquer le splash screen après seulement 500ms (au lieu de 1000ms)
    setTimeout(() => {
        const splashScreen = document.getElementById('splashScreen');
        if (splashScreen) {
            splashScreen.style.display = 'none';
        }
        document.getElementById('screen1').style.display = 'flex';
    }, 500); // Réduit à 500ms

    // Initialiser les événements IMMÉDIATEMENT
    initEvents();
})();

// =============================================
// INITIALISATION ONE SIGNAL (chargé en différé)
// =============================================

function initOneSignal() {
    // Charger OneSignal en arrière-plan sans bloquer
    if (typeof OneSignal !== 'undefined') {
        setTimeout(() => {
            OneSignalDeferred = OneSignalDeferred || [];
            OneSignalDeferred.push(async function(OneSignal) {
                await OneSignal.init({
                    appId: "2e89b080-11c8-4e0c-b4cd-75a28602fa03",
                    safari_web_id: "web.onesignal.auto.3cbb98e8-d926-4cfe-89ae-1bc86ff7cf70"
                });
            });
        }, 1000); // Différé de 1 seconde
    }
}

// =============================================
// GESTION DES ÉVÉNEMENTS OPTIMISÉE
// =============================================

function initEvents() {
    // Utiliser event delegation pour moins d'écouteurs
    document.addEventListener('click', function(e) {
        const target = e.target;
        
        // Inscrivez-vous
        if (target.id === 'inscrireBtn' || target.closest('#inscrireBtn')) {
            document.getElementById('screen1').style.display = 'none';
            document.getElementById('screen2').style.display = 'flex';
            return;
        }
        
        // Ajouter à l'écran d'accueil
        if (target.id === 'addToHomeBtn' || target.closest('#addToHomeBtn')) {
            handleAddToHome();
            return;
        }
        
        // Connectez-vous
        if (target.id === 'loginBtn' || target.closest('#loginBtn')) {
            window.location.href = 'ConnexionUser.html';
            return;
        }
        
        // S'inscrire (étape 1)
        if (target.id === 'registerBtn' || target.closest('#registerBtn')) {
            registerUser();
            return;
        }
        
        // Retour
        if (target.id === 'backBtn1' || target.closest('#backBtn1')) {
            document.getElementById('screen2').style.display = 'none';
            document.getElementById('screen1').style.display = 'flex';
            return;
        }
    });
    
    // Validation en temps réel (optionnel mais rapide)
    const usernameInput = document.getElementById('username');
    const phoneInput = document.getElementById('phone1');
    
    if (usernameInput) {
        usernameInput.addEventListener('input', function() {
            hideError('usernameError');
        });
    }
    
    if (phoneInput) {
        phoneInput.addEventListener('input', function() {
            hideError('phone1Error');
        });
    }
    
    // Soumission avec Enter
    document.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && document.getElementById('screen2').style.display === 'flex') {
            registerUser();
        }
    });
}

// =============================================
// FONCTION D'INSCRIPTION ULTRA RAPIDE
// =============================================

async function registerUser() {
    if (isRegistering) return;
    
    // Validation RAPIDE
    const username = document.getElementById('username').value.trim();
    const phone1 = document.getElementById('phone1').value.trim();
    
    // Validation immédiate (pas de boucles)
    if (username.length < 3) {
        showError('usernameError', 'Minimum 3 caractères');
        return;
    }
    
    if (!phone1 || phone1.length < 10) {
        showError('phone1Error', 'Numéro invalide');
        return;
    }
    
    const registerBtn = document.getElementById('registerBtn');
    
    try {
        isRegistering = true;
        // Animation minimale
        if (registerBtn) {
            registerBtn.disabled = true;
            const btnText = registerBtn.querySelector('.btn-text');
            const btnLoading = registerBtn.querySelector('.btn-loading');
            if (btnText) btnText.style.display = 'none';
            if (btnLoading) btnLoading.style.display = 'flex';
        }

        // Préparer les données SIMPLES
        const userData = {
            username: username,
            phone1: phone1,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(), // Plus rapide que new Date()
            balance: 0,
            email: `${phone1.replace(/\D/g, '').slice(-10)}@flex.app`, // Email simplifié
            password: 'flex' // Mot de passe minimal
        };

        console.log('🚀 Début inscription rapide...');

        // Vérification et création en PARALLÈLE si possible
        const [phoneSnapshot] = await Promise.all([
            db.collection('users').where('phone1', '==', userData.phone1).get()
        ]);

        if (!phoneSnapshot.empty) {
            throw new Error('Numéro déjà utilisé');
        }

        // Ajout direct sans vérifications supplémentaires
        const docRef = await db.collection('users').add(userData);
        
        // Stockage minimal
        localStorage.setItem('currentUserId', docRef.id);
        localStorage.setItem('userName', userData.username);
        
        console.log('✅ Inscription réussie en', Date.now(), 'ms');
        
        // Message rapide et redirection IMMÉDIATE
        showStatus('🎉 Bienvenue !', 'success');
        
        // Redirection ULTRA RAPIDE (pas de setTimeout long)
        setTimeout(() => {
            window.location.href = 'Flex.html';
        }, 800); // Seulement 800ms d'attente

    } catch (error) {
        console.error('❌ Erreur:', error);
        
        // Messages d'erreur courts
        if (error.message.includes('déjà')) {
            showStatus('Numéro déjà utilisé', 'error');
        } else {
            showStatus('Erreur, réessayez', 'error');
        }
        
        // Réactivation rapide du bouton
        isRegistering = false;
        if (registerBtn) {
            registerBtn.disabled = false;
            const btnText = registerBtn.querySelector('.btn-text');
            const btnLoading = registerBtn.querySelector('.btn-loading');
            if (btnText) btnText.style.display = 'block';
            if (btnLoading) btnLoading.style.display = 'none';
        }
    }
}

// =============================================
// FONCTIONS UTILITAIRES OPTIMISÉES
// =============================================

function handleAddToHome() {
    // Message court et direct
    const message = /iPhone|iPad|iPod/.test(navigator.userAgent) 
        ? '📤 Partager → "Sur l\'écran d\'accueil"' 
        : /Android/.test(navigator.userAgent) 
            ? '⋮ → "Ajouter à l\'écran d\'accueil"' 
            : 'Menu → Installer l\'app';
    
    showStatus(message, 'info');
}

function showError(elementId, message) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        element.style.display = 'block';
    }
}

function hideError(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.style.display = 'none';
    }
}

function showStatus(message, type) {
    const statusElement = document.getElementById('statusMessage');
    if (statusElement) {
        statusElement.textContent = message;
        statusElement.className = `status-message ${type}`;
        statusElement.style.display = 'block';
        
        // Cacher plus rapidement
        setTimeout(() => {
            statusElement.style.display = 'none';
        }, 3000);
    }
}

// EmailJS en différé (ne bloque pas l'inscription)
function sendWelcomeEmail(userEmail, username) {
    // Exécuter en arrière-plan sans attendre
    setTimeout(() => {
        if (typeof emailjs !== 'undefined') {
            emailjs.init("7F-uARamfvGZGKFRM");
            emailjs.send("service_gy2p5i2", "template_ioencme", {
                to_email: userEmail,
                user_name: username,
                from_name: "FLEX"
            }).catch(() => { /* Ignorer les erreurs d'email */ });
        }
    }, 2000); // 2 secondes après l'inscription
}

// Initialiser OneSignal après le chargement de la page
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initOneSignal);
} else {
    initOneSignal();
}