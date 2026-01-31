// =============================================
// CONFIGURATION FIREBASE
// =============================================

const firebaseConfig = {
    apiKey: "AIzaSyDwaX8mT0dze3AWY15mQMfbcuAolzCCvvI",
    authDomain: "flex-421be.firebaseapp.com",
    projectId: "flex-421be",
    storageBucket: "flex-421be.firebasestorage.app",
    messagingSenderId: "836521847175",
    appId: "1:836521847175:web:e85e459dde8c58975b8b22",
    measurementId: "G-WMVHCZ6Z7N"
};

// Initialiser Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

// =============================================
// VARIABLES GLOBALES
// =============================================

let isLoggingIn = false;
let deferredPrompt = null;
let installButton = null;

// =============================================
// DÉMARRAGE DE L'APPLICATION
// =============================================

document.addEventListener('DOMContentLoaded', function() {
    console.log("🔐 Application de connexion FLEX démarrée");
    
    // Initialiser les événements
    initEvents();
    
    // Vérifier si l'utilisateur est déjà connecté
    checkExistingSession();
    
    // Initialiser PWA
    initPWA();
});

// =============================================
// INITIALISATION DES ÉVÉNEMENTS
// =============================================

function initEvents() {
    // Bouton flèche pour la connexion simplifiée
    const loginArrowBtn = document.getElementById('loginArrowBtn');
    if (loginArrowBtn) {
        loginArrowBtn.addEventListener('click', handleSimpleLogin);
    }
    
    // Champ numéro - Entrée clavier
    const phoneInput = document.getElementById('phoneNumberSimple');
    if (phoneInput) {
        phoneInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                handleSimpleLogin();
            }
        });
        
        // Validation en temps réel
        phoneInput.addEventListener('input', validatePhoneRealTime);
        phoneInput.addEventListener('blur', validatePhoneRealTime);
    }
    
    // Bouton téléchargement
    const downloadBtn = document.getElementById('downloadBtn');
    if (downloadBtn) {
        downloadBtn.addEventListener('click', handleDownload);
    }
    
    // Bouton "Inscrivez-vous"
    const registerBtn = document.getElementById('registerBtn');
    if (registerBtn) {
        registerBtn.addEventListener('click', goToRegister);
    }
    
    // Bouton Installation PWA
    const pwaInstallBtn = document.getElementById('pwaInstallBtn');
    if (pwaInstallBtn) {
        pwaInstallBtn.addEventListener('click', handleAddToHome);
    }
}

// =============================================
// CONNEXION SIMPLIFIÉE (SANS MOT DE PASSE)
// =============================================

async function handleSimpleLogin() {
    if (isLoggingIn) return;
    
    const phoneInput = document.getElementById('phoneNumberSimple');
    const phone = phoneInput.value.trim();
    
    // Validation du numéro
    if (!phone || !isValidPhone(phone)) {
        showError('Format de téléphone invalide. Ex: +225 07 12 34 56 78');
        phoneInput.classList.add('error');
        phoneInput.focus();
        return;
    }
    
    phoneInput.classList.remove('error');
    
    try {
        isLoggingIn = true;
        
        // Afficher l'animation de chargement sur la flèche
        const arrowBtn = document.getElementById('loginArrowBtn');
        if (arrowBtn) {
            const originalHTML = arrowBtn.innerHTML;
            arrowBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            arrowBtn.disabled = true;
            
            // Restaurer après erreur ou timeout
            setTimeout(() => {
                if (arrowBtn) {
                    arrowBtn.innerHTML = originalHTML;
                    arrowBtn.disabled = false;
                }
            }, 10000);
        }
        
        console.log('🔐 Recherche de compte avec le numéro:', phone);
        
        // Vérifier si le compte existe dans Firestore
        const querySnapshot = await db.collection('users')
            .where('phone1', '==', phone)
            .get();

        if (querySnapshot.empty) {
            throw new Error('Aucun compte trouvé avec ce numéro');
        }

        const userDoc = querySnapshot.docs[0];
        const userData = userDoc.data();
        
        console.log('✅ Compte trouvé:', userData.username || 'Utilisateur');
        
        // Sauvegarder la session
        localStorage.setItem('currentUserId', userDoc.id);
        localStorage.setItem('userPhone', userData.phone1);
        localStorage.setItem('userEmail', userData.email || '');
        localStorage.setItem('userName', userData.username || 'Utilisateur');
        localStorage.setItem('userLastLogin', new Date().toISOString());
        
        // Mettre à jour la dernière connexion
        await db.collection('users').doc(userDoc.id).update({
            lastLogin: new Date()
        });

        showStatus('✅ Connexion réussie ! Redirection...', 'success');
        
        // Redirection vers Flex
        setTimeout(() => {
            window.location.href = 'Flex.html';
        }, 1500);

    } catch (error) {
        console.error('💥 Erreur de connexion:', error);
        
        let errorMessage = 'Erreur de connexion';
        
        if (error.message.includes('Aucun compte trouvé')) {
            errorMessage = 'Aucun compte trouvé avec ce numéro';
        } else if (error.code === 'unavailable') {
            errorMessage = 'Problème de connexion internet';
        } else {
            errorMessage = error.message;
        }
        
        showStatus(errorMessage, 'error');
        
        // Restaurer le bouton flèche
        const arrowBtn = document.getElementById('loginArrowBtn');
        if (arrowBtn) {
            arrowBtn.innerHTML = '<i class="fas fa-arrow-right"></i>';
            arrowBtn.disabled = false;
        }
        
    } finally {
        isLoggingIn = false;
    }
}

// =============================================
// VALIDATION EN TEMPS RÉEL
// =============================================

function validatePhoneRealTime() {
    const phone = this.value;
    const phoneInput = document.getElementById('phoneNumberSimple');
    
    if (phone && !isValidPhone(phone)) {
        phoneInput.classList.add('error');
    } else {
        phoneInput.classList.remove('error');
    }
}

function isValidPhone(phone) {
    // Format flexible pour les numéros de Côte d'Ivoire
    const phoneRegex = /^(\+225|225|0)?[0-9\s\-]{8,15}$/;
    return phoneRegex.test(phone);
}

// =============================================
// GESTION DU TÉLÉCHARGEMENT
// =============================================

function handleDownload() {
    showStatus('📱 Téléchargement de l\'application FLEX...', 'info');
    
    // Simuler un téléchargement
    setTimeout(() => {
        // URL de téléchargement de l'application (à remplacer par le vrai lien)
        const downloadUrl = 'https://play.google.com/store/apps/details?id=com.flex.ci';
        
        // Ouvrir dans un nouvel onglet
        window.open(downloadUrl, '_blank');
        
        showStatus('✅ Redirection vers le téléchargement...', 'success');
    }, 500);
}

// =============================================
// NAVIGATION
// =============================================

function goToRegister() {
    window.location.href = 'Inscription.html';
}

// =============================================
// VÉRIFICATION DE SESSION
// =============================================

function checkExistingSession() {
    const userId = localStorage.getItem('currentUserId');
    if (userId) {
        db.collection('users').doc(userId).get()
            .then((doc) => {
                if (doc.exists) {
                    setTimeout(() => {
                        window.location.href = 'Flex.html';
                    }, 1000);
                } else {
                    localStorage.removeItem('currentUserId');
                }
            })
            .catch((error) => {
                console.error('Erreur de vérification de session:', error);
            });
    }
}

// =============================================
// GESTION DES MESSAGES
// =============================================

function showError(message) {
    showStatus(message, 'error');
}

function showStatus(message, type) {
    const statusElement = document.getElementById('statusMessage');
    if (statusElement) {
        statusElement.textContent = message;
        statusElement.className = `status-message ${type}`;
        statusElement.style.display = 'block';
        
        setTimeout(() => {
            statusElement.style.display = 'none';
        }, 5000);
    } else {
        alert(message);
    }
}

// =============================================
// GESTION PWA (INSTALLATION)
// =============================================

function initPWA() {
    console.log('🚀 Initialisation PWA...');
    
    // Vérifier si déjà installé
    if (isStandalone()) {
        console.log('✅ FLEX déjà installé en PWA');
        updateAfterSuccessfulInstall();
        return;
    }
    
    // Écouter l'événement beforeinstallprompt
    window.addEventListener('beforeinstallprompt', (e) => {
        console.log('✅ Installation PWA disponible !');
        
        // Empêcher l'affichage automatique
        e.preventDefault();
        
        // Stocker l'événement pour l'utiliser plus tard
        deferredPrompt = e;
        
        // Mettre à jour le bouton d'installation
        updateInstallButtonUI();
    });
}

function updateInstallButtonUI() {
    const pwaBtn = document.getElementById('pwaInstallBtn');
    if (!pwaBtn) return;
    
    installButton = pwaBtn;
    
    // Si l'installation est disponible, changer le bouton
    if (deferredPrompt && !isStandalone()) {
        pwaBtn.innerHTML = '<i class="fas fa-download"></i> INSTALLER FLEX';
        pwaBtn.style.background = 'linear-gradient(135deg, #ff7900, #ff8c42)';
        pwaBtn.style.color = 'white';
        pwaBtn.style.fontWeight = 'bold';
        pwaBtn.style.boxShadow = '0 4px 15px rgba(255, 107, 53, 0.4)';
        pwaBtn.style.border = 'none';
        
        // Ajouter un effet de pulsation
        pwaBtn.style.animation = 'pulseInstall 2s infinite';
        
        // Ajouter le CSS pour l'animation
        if (!document.querySelector('#pulse-install-animation')) {
            const style = document.createElement('style');
            style.id = 'pulse-install-animation';
            style.textContent = `
                @keyframes pulseInstall {
                    0% { transform: scale(1); box-shadow: 0 4px 15px rgba(255, 107, 53, 0.4); }
                    50% { transform: scale(1.03); box-shadow: 0 6px 20px rgba(255, 107, 53, 0.6); }
                    100% { transform: scale(1); box-shadow: 0 4px 15px rgba(255, 107, 53, 0.4); }
                }
            `;
            document.head.appendChild(style);
        }
    }
}

async function handleAddToHome() {
    console.log('🚀 Lancement installation PWA...');
    
    // Vérifier si déjà installé
    if (isStandalone()) {
        showStatus('✅ FLEX est déjà installé sur votre écran d\'accueil !', 'success');
        return;
    }
    
    // Détecter l'appareil
    if (isAndroid() && isChrome() && deferredPrompt) {
        // Android/Chrome : Installation automatique
        await triggerAutomaticInstall();
    } else if (isIOS()) {
        // iOS : Instructions manuelles
        showIOSInstallGuide();
    } else if (isAndroid()) {
        // Android autre navigateur
        showAndroidInstallGuide();
    } else {
        // Autres navigateurs/ordinateurs
        showGenericInstallGuide();
    }
}

async function triggerAutomaticInstall() {
    if (!deferredPrompt) {
        console.log('⚠️ Prompt d\'installation non disponible');
        showAndroidInstallGuide();
        return;
    }
    
    try {
        console.log('🎯 Déclenchement du prompt d\'installation...');
        
        // Afficher un indicateur de chargement
        if (installButton) {
            const originalHTML = installButton.innerHTML;
            installButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Installation...';
            installButton.disabled = true;
        }
        
        // DÉCLENCHER LE PROMPT D'INSTALLATION NATIF
        deferredPrompt.prompt();
        
        // Attendre la décision de l'utilisateur
        const choiceResult = await deferredPrompt.userChoice;
        
        console.log('Résultat installation:', choiceResult.outcome);
        
        // Réinitialiser le bouton
        if (installButton) {
            installButton.disabled = false;
            installButton.innerHTML = '<i class="fas fa-download"></i> INSTALLER FLEX';
        }
        
        if (choiceResult.outcome === 'accepted') {
            console.log('✅ Utilisateur a accepté l\'installation !');
            showStatus('✅ Installation réussie ! FLEX sera ajouté à votre écran d\'accueil.', 'success');
            updateAfterSuccessfulInstall();
        } else {
            console.log('❌ Installation refusée par l\'utilisateur');
            showStatus('Installation annulée', 'info');
        }
        
        // Réinitialiser la variable
        deferredPrompt = null;
        
    } catch (error) {
        console.error('💥 Erreur lors de l\'installation:', error);
        
        // Réinitialiser le bouton en cas d'erreur
        if (installButton) {
            installButton.disabled = false;
            installButton.innerHTML = '<i class="fas fa-download"></i> INSTALLER FLEX';
        }
        
        showStatus('Erreur d\'installation', 'error');
        showAndroidInstallGuide();
    }
}

// =============================================
// GUIDES D'INSTALLATION PWA
// =============================================

function showIOSInstallGuide() {
    alert('Pour installer FLEX sur iOS:\n\n1. Ouvrez cette page dans Safari\n2. Touchez l\'icône 📤 Partager\n3. Faites défiler vers le bas\n4. Touchez "Sur l\'écran d\'accueil"\n5. Touchez "Ajouter" en haut à droite');
}

function showAndroidInstallGuide() {
    alert('Pour installer FLEX sur Android:\n\n1. Ouvrez le menu du navigateur (⋮ ou ⋯)\n2. Touchez "Ajouter à l\'écran d\'accueil"\n3. Touchez "Ajouter" ou "Installer"\n4. Acceptez les permissions si demandées');
}

function showGenericInstallGuide() {
    alert('Pour installer FLEX:\n\nCherchez l\'option d\'installation dans le menu de votre navigateur\n(Chrome: ⋮ → "Installer FLEX")\n(Safari: 📤 → "Sur l\'écran d\'accueil")');
}

function updateAfterSuccessfulInstall() {
    const pwaBtn = document.getElementById('pwaInstallBtn');
    if (!pwaBtn) return;
    
    pwaBtn.innerHTML = '<i class="fas fa-check-circle"></i> DÉJÀ INSTALLÉ';
    pwaBtn.style.background = '#4CAF50';
    pwaBtn.style.animation = 'none';
    pwaBtn.style.boxShadow = '0 4px 12px rgba(76, 175, 80, 0.3)';
    pwaBtn.disabled = true;
    pwaBtn.style.opacity = '0.9';
    pwaBtn.style.cursor = 'default';
    pwaBtn.style.border = 'none';
}

// =============================================
// DÉTECTION DU TYPE D'APPAREIL
// =============================================

function isAndroid() {
    const ua = navigator.userAgent.toLowerCase();
    return /android/.test(ua);
}

function isChrome() {
    const ua = navigator.userAgent.toLowerCase();
    return /chrome/.test(ua) && !/edg/.test(ua);
}

function isIOS() {
    const ua = navigator.userAgent.toLowerCase();
    return /iphone|ipad|ipod/.test(ua) || 
           (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || 
           window.navigator.standalone === true;
}

// =============================================
// ÉVÉNEMENTS GLOBAUX
// =============================================

window.addEventListener('resize', function() {
    const vh = window.innerHeight * 0.01;
    document.documentElement.style.setProperty('--vh', `${vh}px`);
});

window.dispatchEvent(new Event('resize'));

// Écouter l'installation réussie
window.addEventListener('appinstalled', (evt) => {
    console.log('🎉 FLEX installé avec succès !');
    updateAfterSuccessfulInstall();
});