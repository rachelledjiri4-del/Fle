// =============================================
// PUBLICITE-DETAIL.JS - REÇOIT LES DONNÉES DE PUBLICITE.JS
// =============================================

// Variables
let publicationData = null;
let totalLikes = 0;

// =============================================
// FONCTIONS DE BASE
// =============================================

function navigateTo(page) {
    document.body.style.opacity = '0.7';
    setTimeout(() => {
        window.location.href = page;
    }, 100);
}

// =============================================
// RÉCUPÉRATION DES DONNÉES
// =============================================

function getPublicationData() {
    console.log('🔍 Récupération des données de la publication...');
    
    // 1. D'abord essayer sessionStorage (le plus récent)
    let data = sessionStorage.getItem('publicationFullData');
    
    if (data) {
        try {
            console.log('✅ Données trouvées dans sessionStorage');
            return JSON.parse(data);
        } catch (error) {
            console.error('❌ Erreur parsing sessionStorage:', error);
        }
    }
    
    // 2. Ensuite essayer localStorage (backup)
    data = localStorage.getItem('lastPublicationData');
    if (data) {
        try {
            console.log('✅ Données trouvées dans localStorage');
            return JSON.parse(data);
        } catch (error) {
            console.error('❌ Erreur parsing localStorage:', error);
        }
    }
    
    // 3. Aucune donnée trouvée
    console.error('❌ Aucune donnée de publication trouvée');
    return null;
}

// =============================================
// ÉTATS D'AFFICHAGE
// =============================================

function showLoadingState() {
    const contentContainer = document.getElementById('publicationContent');
    if (!contentContainer) return;
    
    contentContainer.innerHTML = `
        <div class="loading-state">
            <div class="loading-spinner">
                <i class="fas fa-spinner fa-spin"></i>
            </div>
            <h3>Chargement de la publication...</h3>
            <p>Préparation des données</p>
        </div>
    `;
}

function showErrorState() {
    const contentContainer = document.getElementById('publicationContent');
    if (!contentContainer) return;
    
    contentContainer.innerHTML = `
        <div class="error-state">
            <div class="error-icon">
                <i class="fas fa-exclamation-triangle"></i>
            </div>
            <h3>Publication non disponible</h3>
            <p>Les données de la publication n'ont pas pu être chargées.</p>
            <div class="error-actions">
                <button class="btn-back" onclick="navigateTo('publicite.html')">
                    <i class="fas fa-arrow-left"></i> Retour aux publications
                </button>
            </div>
        </div>
    `;
}

// =============================================
// CHARGEMENT ET AFFICHAGE
// =============================================

function loadPublicationData() {
    console.log('📥 Chargement des données...');
    
    // Afficher l'état de chargement
    showLoadingState();
    
    // Récupérer les données
    const data = getPublicationData();
    
    if (!data) {
        console.error('❌ Impossible de charger les données');
        showErrorState();
        return false;
    }
    
    publicationData = data;
    totalLikes = publicationData.likes || 0;
    
    console.log('✅ Données chargées:', publicationData.title);
    
    // Afficher la publication
    displayPublication();
    
    // Initialiser les événements
    initEvents();
    
    return true;
}

function displayPublication() {
    const contentContainer = document.getElementById('publicationContent');
    if (!contentContainer || !publicationData) return;
    
    contentContainer.innerHTML = generatePublicationHTML();
}

function generatePublicationHTML() {
    const pub = publicationData;
    
    // Données de base
    const title = pub.title || 'Publication';
    const ville = pub.ville || '';
    const description = pub.description || 'Description non disponible.';
    const image = pub.image || 'https://baab.ci/wp-content/uploads/2020/09/Afia1-3.jpg';
    const views = formatNumber(pub.views || 0);
    const likes = formatNumber(pub.likes || 0);
    
    // Informations supplémentaires
    const category = getCategoryLabel(pub.category);
    const subtitle = getSubtitle(pub.category, pub.sousCategory);
    const date = formatDate(pub.publishedAt || pub.createdAt);
    
    // Restaurants
    let restaurantsHTML = '';
    if (pub.restaurants && pub.restaurants.length > 0) {
        pub.restaurants.forEach((restaurant, index) => {
            restaurantsHTML += generateRestaurantHTML(restaurant, index + 1);
        });
    }
    
    return `
        <!-- Hero Section -->
        <section class="hero-section">
            <div class="hero-image" style="background-image: url('${image}')">
                <div class="hero-overlay"></div>
                <div class="hero-content">
                    <h1 class="hero-title">${title}</h1>
                    <p class="hero-subtitle">${subtitle}</p>
                    ${ville ? `<p class="hero-location">${ville}</p>` : ''}
                </div>
            </div>
            
            <div class="publication-meta">
                <div class="publisher-info">
                    <div class="publisher-avatar">F</div>
                    <div>
                        <h3 class="publisher-name">FLEX <i class="fas fa-check-circle verified"></i></h3>
                        <p class="publish-date">${date} • ${category}</p>
                    </div>
                </div>
                <div class="publication-stats">
                    <span><i class="fas fa-eye"></i> <span id="totalViews">${views}</span></span>
                    <span><i class="fas fa-heart"></i> <span id="totalLikes">${likes}</span></span>
                </div>
            </div>
        </section>

        <!-- Description -->
        <section class="intro-section">
            <p class="intro-text">${description}</p>
        </section>

        <!-- Contenu principal -->
        ${restaurantsHTML}

        <!-- Conclusion -->
        <section class="conclusion-section">
            <h3><i class="fas fa-award"></i> Notre conclusion</h3>
            <p>${pub.conclusion || 'Une sélection de qualité recommandée par notre équipe.'}</p>
            <div class="signature">
                <strong>L'équipe FLEX</strong><br>
                Experts en découvertes
            </div>
        </section>
    `;
}

function generateRestaurantHTML(restaurant, rank) {
    const name = restaurant.name || `Établissement ${rank}`;
    const title = restaurant.title || '';
    const description = restaurant.description || 'Description non disponible.';
    const image = restaurant.image || 'https://baab.ci/wp-content/uploads/2020/09/Afia1-3.jpg';
    const location = restaurant.location || '';
    
    // Notes
    let stars = restaurant.stars || 4.5;
    let avgRating = restaurant.averageRating || 18.0;
    
    if (typeof stars === 'string') stars = parseFloat(stars);
    if (typeof avgRating === 'string') avgRating = parseFloat(avgRating);
    
    stars = Math.min(stars, 5);
    avgRating = Math.min(avgRating, 20);
    
    const starsHTML = generateStarsHTML(stars);
    
    // Notes détaillées
    let ratingsHTML = '';
    if (restaurant.ratings && restaurant.ratings.length > 0) {
        restaurant.ratings.forEach(rating => {
            if (rating.name && rating.value !== undefined) {
                const value = Number(rating.value);
                const percentage = (value / 20) * 100;
                ratingsHTML += `
                    <div class="rating-item">
                        <span class="rating-label">${rating.name}</span>
                        <span class="rating-value">${value.toFixed(1)}/20</span>
                        <div class="rating-bar">
                            <div class="rating-fill" style="width: ${percentage}%"></div>
                        </div>
                    </div>
                `;
            }
        });
    }
    
    return `
        <section class="restaurant-section" data-restaurant="${rank}">
            <div class="restaurant-rank">N°${rank}</div>
            <h2 class="restaurant-name">${name}
                <span class="rating-stars">
                    ${starsHTML}
                    <span class="rating-text">${stars.toFixed(1)}/5</span>
                </span>
            </h2>
            
            <div class="restaurant-content">
                <div class="restaurant-cover">
                    <img src="${image}" alt="${name}" 
                         onerror="this.src='https://baab.ci/wp-content/uploads/2020/09/Afia1-3.jpg'">
                </div>
                <div class="restaurant-description">
                    ${title ? `<h3>${title}</h3>` : ''}
                    <p>${description}</p>
                </div>
            </div>

            ${ratingsHTML ? `
            <div class="ratings-section">
                <h3><i class="fas fa-chart-bar"></i> Évaluations</h3>
                <div class="ratings-grid">
                    ${ratingsHTML}
                </div>
                
                <!-- Moyenne et étoiles -->
                <div class="average-rating">
                    <div class="average-score">
                        <h4>MOYENNE</h4>
                        <div class="score-value">${avgRating.toFixed(1)}/20</div>
                    </div>
                    <div class="stars-display">
                        <div class="stars-container">
                            ${starsHTML}
                        </div>
                        <span class="stars-text">${stars.toFixed(1)}/5 étoiles</span>
                    </div>
                </div>
            </div>
            ` : ''}

            <!-- Actions -->
            <div class="action-buttons">
                ${location ? `
                <button class="action-btn location-btn" onclick="showLocation('${location}')">
                    <i class="fas fa-map-marker-alt"></i> Localisation
                </button>
                ` : ''}
                <button class="action-btn contact-btn" onclick="showContactInfo(${rank})">
                    <i class="fas fa-phone"></i> Contacter
                </button>
                <button class="action-btn like-btn" onclick="toggleFavorite(${rank})">
                    <i class="far fa-heart"></i> Favoris
                </button>
            </div>
        </section>
    `;
}

// =============================================
// FONCTIONS UTILITAIRES
// =============================================

function generateStarsHTML(rating) {
    if (rating === undefined || rating === null) rating = 4.5;
    
    const numericRating = Number(rating);
    if (isNaN(numericRating)) rating = 4.5;
    
    let starsHTML = '';
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    
    for (let i = 1; i <= 5; i++) {
        if (i <= fullStars) {
            starsHTML += '<i class="fas fa-star"></i>';
        } else if (i === fullStars + 1 && hasHalfStar) {
            starsHTML += '<i class="fas fa-star-half-alt"></i>';
        } else {
            starsHTML += '<i class="far fa-star"></i>';
        }
    }
    
    return starsHTML;
}

function formatDate(date) {
    if (!date) return 'Récemment';
    
    try {
        let dateObj;
        if (date.toDate) {
            dateObj = date.toDate();
        } else if (date.seconds) {
            dateObj = new Date(date.seconds * 1000);
        } else {
            dateObj = new Date(date);
        }
        
        const now = new Date();
        const diffMs = now - dateObj;
        const diffDays = Math.floor(diffMs / 86400000);
        
        if (diffDays === 0) return 'Aujourd\'hui';
        if (diffDays === 1) return 'Hier';
        if (diffDays < 7) return `Il y a ${diffDays} jours`;
        if (diffDays < 30) return `Il y a ${Math.floor(diffDays/7)} semaines`;
        
        return dateObj.toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
        
    } catch (error) {
        return 'Récemment';
    }
}

function getCategoryLabel(category) {
    const labels = {
        'immobilier': 'Immobilier',
        'top-special': 'Top Spécial',
        'evenement': 'Événement',
        'restaurant': 'Restaurants'
    };
    return labels[category] || 'Publication';
}

function getSubtitle(category, sousCategory) {
    if (category === 'top-special') {
        if (sousCategory === 'restaurant') return 'des meilleurs restaurants';
        if (sousCategory === 'spa') return 'des meilleurs spas';
        if (sousCategory === 'hotel') return 'des meilleurs hôtels';
        return 'des meilleurs établissements';
    } else if (category === 'immobilier') {
        if (sousCategory === 'agences') return 'des meilleures agences';
        if (sousCategory === 'appartements') return 'des meilleurs appartements';
        return 'des meilleures offres';
    } else if (category === 'evenement') {
        if (sousCategory === 'concerts') return 'des meilleurs concerts';
        if (sousCategory === 'festivals') return 'des meilleurs festivals';
        return 'des meilleurs événements';
    }
    return 'des meilleures découvertes';
}

function formatNumber(num) {
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
    return num.toString();
}

// =============================================
// INTERACTIONS
// =============================================

function showLocation(location) {
    alert(`📍 Localisation: ${location}`);
}

function showContactInfo(restaurantNumber) {
    alert(`📞 Contact restaurant N°${restaurantNumber}`);
}

function toggleFavorite(restaurantNumber) {
    const buttons = document.querySelectorAll('.like-btn');
    const button = buttons[restaurantNumber - 1];
    
    if (button) {
        const heartIcon = button.querySelector('i');
        const likesElement = document.getElementById('totalLikes');
        
        if (heartIcon.classList.contains('far')) {
            // Ajouter
            heartIcon.classList.remove('far');
            heartIcon.classList.add('fas');
            totalLikes++;
            
            // Animation
            heartIcon.style.transform = 'scale(1.3)';
            setTimeout(() => {
                heartIcon.style.transform = 'scale(1)';
            }, 300);
            
            alert('❤️ Ajouté aux favoris');
        } else {
            // Retirer
            heartIcon.classList.remove('fas');
            heartIcon.classList.add('far');
            totalLikes = Math.max(0, totalLikes - 1);
            
            alert('Retiré des favoris');
        }
        
        // Mettre à jour l'affichage
        if (likesElement) {
            likesElement.textContent = formatNumber(totalLikes);
        }
    }
}

// =============================================
// INITIALISATION ÉVÉNEMENTS
// =============================================

function initEvents() {
    // Bouton retour
    const backBtn = document.getElementById('backBtn');
    if (backBtn) {
        backBtn.addEventListener('click', () => {
            window.history.back();
        });
    }
    
    // Profil utilisateur
    const profileCircle = document.getElementById('profileCircle');
    if (profileCircle) {
        profileCircle.addEventListener('click', () => {
            navigateTo('profil.html');
        });
    }
    
    // Touche Escape
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            window.history.back();
        }
    });
}

// =============================================
// INITIALISATION PAGE
// =============================================

function initPage() {
    console.log('🚀 Initialisation page détail...');
    
    // Charger les données
    const success = loadPublicationData();
    
    if (success) {
        // Effet de transition
        setTimeout(() => {
            document.body.style.opacity = '1';
        }, 100);
        
        console.log('✅ Page détail initialisée');
    }
}

// =============================================
// DÉMARRAGE
// =============================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 DOM chargé - Page détail');
    setTimeout(() => initPage(), 50);
});

// =============================================
// STYLES DYNAMIQUES
// =============================================

const dynamicStyles = document.createElement('style');
dynamicStyles.textContent = `
    /* États de chargement et erreur */
    .loading-state, .error-state {
        text-align: center;
        padding: 60px 20px;
        background: white;
        border-radius: 16px;
        margin: 20px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.08);
    }
    
    .loading-spinner {
        font-size: 48px;
        color: #FF6B35;
        margin-bottom: 20px;
    }
    
    .error-icon {
        font-size: 64px;
        color: #DC3545;
        margin-bottom: 20px;
    }
    
    .loading-state h3, .error-state h3 {
        color: #333;
        margin-bottom: 10px;
        font-size: 18px;
        font-weight: 600;
    }
    
    .loading-state p, .error-state p {
        color: #666;
        font-size: 14px;
        margin-bottom: 30px;
        line-height: 1.5;
    }
    
    .error-actions {
        display: flex;
        justify-content: center;
    }
    
    .btn-back {
        padding: 12px 24px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 600;
        background: #FF6B35;
        color: white;
        border: none;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        transition: all 0.2s;
    }
    
    .btn-back:hover {
        background: #FF8C42;
        transform: translateY(-2px);
    }
    
    /* Styles pour les évaluations */
    .ratings-section {
        margin: 20px 0;
        padding: 20px;
        background: #f9f9f9;
        border-radius: 12px;
    }
    
    .ratings-section h3 {
        margin-bottom: 15px;
        color: #333;
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .ratings-grid {
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin-bottom: 20px;
    }
    
    .rating-item {
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .rating-label {
        flex: 1;
        font-weight: 500;
        color: #333;
    }
    
    .rating-value {
        font-weight: 600;
        color: #FF6B35;
        min-width: 60px;
        text-align: right;
    }
    
    .rating-bar {
        flex: 2;
        height: 8px;
        background: #e0e0e0;
        border-radius: 4px;
        overflow: hidden;
    }
    
    .rating-fill {
        height: 100%;
        background: linear-gradient(90deg, #FF6B35, #FF8C42);
        border-radius: 4px;
    }
    
    .average-rating {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 15px;
        background: white;
        border-radius: 12px;
        border: 2px solid #FF6B35;
    }
    
    .average-score h4 {
        color: #666;
        font-size: 12px;
        margin-bottom: 5px;
        text-transform: uppercase;
    }
    
    .score-value {
        font-size: 24px;
        font-weight: 700;
        color: #FF6B35;
    }
    
    .stars-display {
        text-align: center;
    }
    
    .stars-container {
        font-size: 20px;
        color: #FFD700;
        margin-bottom: 5px;
    }
    
    .stars-text {
        font-size: 12px;
        color: #666;
    }
`;

// Ajouter les styles au document
if (document.head) {
    document.head.appendChild(dynamicStyles);
}