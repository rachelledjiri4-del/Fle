// a2hs.js - Gestionnaire d'installation sur l'écran d'accueil
class A2HSManager {
  constructor() {
    this.promptEvent = null;
    this.isOnline = window.location.protocol === 'https:';
    this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    this.alreadyInstalled = window.matchMedia('(display-mode: standalone)').matches;
    this.userDismissed = localStorage.getItem('a2hs_dismissed') === 'true';
    this.promptShown = false;
    this.visitedCount = parseInt(localStorage.getItem('a2hs_visit_count') || '0');
  }

  async init() {
    // VÉRIFICATION PRINCIPALE : SI DÉJÀ INSTALLÉ SUR L'ÉCRAN D'ACCUEIL
    if (this.alreadyInstalled) {
      console.log('✅ Application déjà installée sur l\'écran d\'accueil - Aucune invite affichée');
      return; // NE RIEN FAIRE DU TOUT
    }
    
    // Vérifications de base
    if (!this.isOnline || !this.isMobile || this.userDismissed) {
      console.log('🔄 Conditions non remplies pour A2HS');
      return;
    }

    // Incrémenter le compteur de visites
    this.visitedCount++;
    localStorage.setItem('a2hs_visit_count', this.visitedCount.toString());
    
    // Ne montrer qu'à partir de la 2ème visite
    if (this.visitedCount < 2) {
      console.log('👋 Première visite, pas d\'invite encore');
      return;
    }

    try {
      // Enregistrer le Service Worker A2HS
      await navigator.serviceWorker.register('/a2hs-prompt.js');
      console.log('✅ Service Worker A2HS enregistré');

      // Écouter l'événement d'invite système (Android/Chrome)
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        this.promptEvent = e;
        console.log('📱 Événement beforeinstallprompt reçu');
        
        // Afficher l'invite après un délai
        setTimeout(() => {
          if (!this.promptShown && !this.alreadyInstalled) {
            this.showPrompt('system');
          }
        }, 3000);
      });

      // Vérifier les conditions iOS
      if (this.isIOS()) {
        setTimeout(() => {
          if (!this.promptShown && !this.alreadyInstalled) {
            this.showIOSPrompt();
          }
        }, 5000);
      }

    } catch (error) {
      console.warn('⚠️ Service Worker A2HS non enregistré:', error.message);
    }
  }

  isIOS() {
    return /iPhone|iPad|iPod/.test(navigator.userAgent);
  }

  showPrompt(type) {
    if (this.promptShown) return;
    this.promptShown = true;
    
    const modal = document.getElementById('a2hsModal');
    const installBtn = document.getElementById('installBtn');
    const laterBtn = document.getElementById('laterBtn');
    const closeBtn = document.getElementById('closeA2HS');
    const androidPrompt = document.getElementById('androidPrompt');
    const iosPrompt = document.getElementById('iosPrompt');

    if (!modal) return;

    // Configurer selon le type
    if (type === 'system' && this.promptEvent) {
      androidPrompt.style.display = 'block';
      iosPrompt.style.display = 'none';
    } else {
      androidPrompt.style.display = 'none';
      iosPrompt.style.display = 'block';
    }

    // Afficher le modal
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';

    // Gestion des événements
    if (installBtn) {
      installBtn.onclick = () => this.handleInstall(type);
    }

    if (laterBtn) {
      laterBtn.onclick = () => {
        this.userDismissed = true;
        localStorage.setItem('a2hs_dismissed', 'true');
        this.hideModal();
      };
    }

    if (closeBtn) {
      closeBtn.onclick = () => {
        this.userDismissed = true;
        localStorage.setItem('a2hs_dismissed', 'true');
        this.hideModal();
      };
    }

    // Fermer en cliquant à l'extérieur
    modal.onclick = (e) => {
      if (e.target === modal) {
        this.userDismissed = true;
        localStorage.setItem('a2hs_dismissed', 'true');
        this.hideModal();
      }
    };
  }

  showIOSPrompt() {
    if (this.promptShown || this.alreadyInstalled) return;
    
    // Afficher un mini-prompt pour iOS
    const miniPrompt = document.getElementById('miniPrompt');
    if (miniPrompt) {
      miniPrompt.style.display = 'flex';
      
      const miniCloseBtn = document.getElementById('miniCloseBtn');
      if (miniCloseBtn) {
        miniCloseBtn.onclick = () => {
          miniPrompt.style.display = 'none';
          this.userDismissed = true;
          localStorage.setItem('a2hs_dismissed', 'true');
        };
      }
      
      miniPrompt.onclick = () => {
        this.showPrompt('ios');
        miniPrompt.style.display = 'none';
      };
      
      // Cacher automatiquement après 10 secondes
      setTimeout(() => {
        if (miniPrompt.style.display !== 'none') {
          miniPrompt.style.display = 'none';
        }
      }, 10000);
    }
  }

  async handleInstall(type) {
    if (type === 'system' && this.promptEvent) {
      try {
        // Déclencher l'invite d'installation native
        this.promptEvent.prompt();
        
        // Attendre le résultat
        const result = await this.promptEvent.userChoice;
        
        if (result.outcome === 'accepted') {
          console.log('✅ Installation acceptée');
          localStorage.setItem('a2hs_installed', 'true');
          this.showStatus('Installation en cours...', 'success');
        } else {
          console.log('❌ Installation refusée');
          localStorage.setItem('a2hs_dismissed', 'true');
          this.showStatus('Installation annulée', 'info');
        }
        
        this.promptEvent = null;
      } catch (error) {
        console.error('❌ Erreur lors de l\'installation:', error);
        this.showStatus('Erreur d\'installation', 'error');
      }
    } else {
      // Pour iOS, on affiche juste les instructions
      this.showStatus('Suivez les instructions ci-dessus', 'info');
    }
    
    this.hideModal();
  }

  hideModal() {
    const modal = document.getElementById('a2hsModal');
    if (modal) {
      modal.classList.remove('show');
      document.body.style.overflow = '';
    }
  }

  showStatus(message, type) {
    const existingStatus = document.querySelector('.status-message');
    if (existingStatus) existingStatus.remove();
    
    const statusEl = document.createElement('div');
    statusEl.className = `status-message ${type}`;
    statusEl.textContent = message;
    statusEl.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: ${type === 'success' ? 'rgba(46, 139, 87, 0.95)' : 
                  type === 'error' ? 'rgba(220, 53, 69, 0.95)' : 
                  'rgba(255, 107, 53, 0.95)'};
      color: white;
      padding: 12px 20px;
      border-radius: 12px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
      z-index: 10000;
      font-weight: 600;
      max-width: 280px;
      text-align: center;
      backdrop-filter: blur(10px);
      border: 2px solid rgba(255, 255, 255, 0.2);
      opacity: 0;
      animation: statusSlideIn 0.3s ease forwards;
    `;
    
    document.body.appendChild(statusEl);
    
    setTimeout(() => {
      if (statusEl.parentNode) {
        statusEl.style.opacity = '0';
        statusEl.style.transition = 'opacity 0.3s ease';
        setTimeout(() => {
          if (statusEl.parentNode) {
            statusEl.parentNode.removeChild(statusEl);
          }
        }, 300);
      }
    }, 2500);
  }
}

// Initialiser quand la page est chargée
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    const a2hsManager = new A2HSManager();
    a2hsManager.init();
  }, 2000); // Attendre 2 secondes après le chargement
});