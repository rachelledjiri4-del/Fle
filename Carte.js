// =============================================
// SOLUTION AU BLOCAGE NETLIFY
// =============================================

// 1. Réinitialiser l'état de navigation
if (window.performance && window.performance.navigation.type === 2) {
    window.location.reload();
}

// 2. Forcer le rechargement si la page est en cache
if (window.performance && performance.getEntriesByType("navigation")[0]?.type === "back_forward") {
    setTimeout(() => {
        if (document.visibilityState === 'visible') {
            window.location.reload();
        }
    }, 100);
}

// 3. Gestion du cache pour éviter les problèmes
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.getRegistrations().then(function(registrations) {
            for(let registration of registrations) {
                registration.unregister();
            }
        });
    });
}

// 4. Solution pour le bouton retour du navigateur
window.addEventListener('pageshow', function(event) {
    if (event.persisted) {
        window.location.reload();
    }
});

// =============================================
// CONFIGURATION ONE SIGNAL
// =============================================

// VOTRE CONFIGURATION ONE SIGNAL
const ONE_SIGNAL_CONFIG = {
    // VOTRE CLÉ API REST (celle que vous avez donnée)
    REST_API_KEY: "vhjskpimyujq4bap6wv4rcodz",
    
    // VOTRE APP ID (vérifiez dans OneSignal Dashboard)
    APP_ID: "2e89b080-11c8-4e0c-b4cd-75a28602fa03",
    
    // VOTRE SAFARI WEB ID
    SAFARI_WEB_ID: "web.onesignal.auto.3cbb98e8-d926-4cfe-89ae-1bc86ff7cf70"
};

// =============================================
// VARIABLES GLOBALES
// =============================================

let currentUserData = null;
let selectedAmount = 0;
let oneSignalInitialized = false;

// =============================================
// INITIALISATION ONE SIGNAL
// =============================================

// Fonction d'initialisation OneSignal
function initializeOneSignal() {
    console.log('🚀 Initialisation OneSignal...');
    
    // Vérifier si OneSignal est chargé
    if (typeof OneSignalDeferred === 'undefined') {
        console.warn('OneSignal pas encore chargé, nouvelle tentative dans 2 secondes...');
        setTimeout(initializeOneSignal, 2000);
        return;
    }
    
    OneSignalDeferred.push(async function(OneSignal) {
        try {
            console.log('🔄 Configuration OneSignal en cours...');
            
            // Initialiser OneSignal
            await OneSignal.init({
                appId: ONE_SIGNAL_CONFIG.APP_ID,
                safari_web_id: ONE_SIGNAL_CONFIG.SAFARI_WEB_ID,
                allowLocalhostAsSecureOrigin: true,
                
                // Configuration du prompt automatique
                promptOptions: {
                    slidedown: {
                        prompts: [
                            {
                                type: "push",
                                autoPrompt: true,
                                delay: {
                                    pageViews: 1,
                                    timeDelay: 5
                                },
                                text: {
                                    actionMessage: "Activez les notifications pour recevoir vos reçus de transaction",
                                    acceptButton: "Activer",
                                    cancelButton: "Non merci",
                                    title: "Notifications FLEX"
                                }
                            }
                        ]
                    }
                }
            });
            
            console.log('✅ OneSignal initialisé avec succès');
            oneSignalInitialized = true;
            
            // Vérifier la permission actuelle
            const permission = await OneSignal.Notifications.getPermission();
            console.log('📱 Permission notifications:', permission);
            
            if (permission === 'granted') {
                // Récupérer et sauvegarder le playerId
                await savePlayerId();
            } else if (permission === 'default') {
                console.log('👆 Permission non encore demandée');
            }
            
            // Écouter les changements de permission
            OneSignal.Notifications.addEventListener('permissionChange', async (newPermission) => {
                console.log('🔄 Changement de permission:', newPermission);
                
                if (newPermission === 'granted') {
                    // Sauvegarder le nouveau playerId
                    await savePlayerId();
                    
                    // Envoyer une notification de bienvenue
                    const userId = localStorage.getItem('currentUserId');
                    if (userId) {
                        await sendWelcomeNotification(userId);
                    }
                }
            });
            
            // Écouter les clics sur notifications
            OneSignal.Notifications.addEventListener('click', function(event) {
                console.log('📱 Notification cliquée:', event.notification);
                // Vous pouvez ajouter des actions spécifiques ici
            });
            
        } catch (error) {
            console.error('❌ Erreur initialisation OneSignal:', error);
        }
    });
}

// Sauvegarder le playerId
async function savePlayerId() {
    try {
        if (typeof OneSignal === 'undefined') return;
        
        const playerId = await OneSignal.User.PushSubscription.getId();
        
        if (playerId) {
            localStorage.setItem('onesignal_player_id', playerId);
            console.log('✅ PlayerId obtenu:', playerId);
            
            // Sauvegarder dans Firestore
            const userId = localStorage.getItem('currentUserId');
            if (userId) {
                await savePlayerIdToFirestore(userId, playerId);
            }
            
            return playerId;
        } else {
            console.log('⚠️ PlayerId non disponible');
            return null;
        }
    } catch (error) {
        console.error('❌ Erreur récupération playerId:', error);
        return null;
    }
}

// Sauvegarder le playerId dans Firestore
async function savePlayerIdToFirestore(userId, playerId) {
    try {
        if (!userId || !playerId) return;
        
        await db.collection('users').doc(userId).update({
            playerId: playerId,
            notificationEnabled: true,
            lastNotificationUpdate: new Date()
        });
        
        console.log(`✅ PlayerId sauvegardé pour l'utilisateur ${userId}`);
        return true;
    } catch (error) {
        console.error('❌ Erreur sauvegarde playerId Firestore:', error);
        return false;
    }
}

// =============================================
// FONCTIONS DE NOTIFICATION
// =============================================

// Fonction principale pour envoyer des notifications
async function sendNotification(userId, title, message, type = 'info', data = {}) {
    console.log(`📤 Envoi notification à ${userId}: ${title}`);
    
    try {
        // 1. Vérifier que OneSignal est initialisé
        if (!oneSignalInitialized) {
            console.log('⚠️ OneSignal non initialisé, tentative d\'initialisation...');
            initializeOneSignal();
            return false;
        }
        
        // 2. Récupérer le playerId du destinataire
        let targetPlayerId = null;
        
        // Chercher d'abord dans localStorage (pour l'utilisateur courant)
        if (userId === localStorage.getItem('currentUserId')) {
            targetPlayerId = localStorage.getItem('onesignal_player_id');
        }
        
        // Si pas trouvé, chercher dans Firestore
        if (!targetPlayerId) {
            try {
                const userDoc = await db.collection('users').doc(userId).get();
                if (userDoc.exists) {
                    targetPlayerId = userDoc.data().playerId;
                }
            } catch (error) {
                console.log('⚠️ Impossible de récupérer playerId depuis Firestore');
            }
        }
        
        if (!targetPlayerId) {
            console.log(`❌ Aucun playerId trouvé pour l'utilisateur ${userId}`);
            return false;
        }
        
        console.log(`🎯 Notification destinée à playerId: ${targetPlayerId}`);
        
        // 3. Préparer les données de notification
        const notificationData = {
            app_id: ONE_SIGNAL_CONFIG.APP_ID,
            include_player_ids: [targetPlayerId],
            headings: { 
                "en": title,
                "fr": title 
            },
            contents: { 
                "en": message,
                "fr": message 
            },
            priority: 10,
            ios_sound: "notification.wav",
            android_sound: "notification",
            android_accent_color: getNotificationColor(type),
            data: {
                type: type,
                userId: userId,
                timestamp: new Date().toISOString(),
                ...data
            }
        };
        
        // 4. Envoyer la notification via l'API REST OneSignal
        const response = await fetch('https://onesignal.com/api/v1/notifications', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Basic ${ONE_SIGNAL_CONFIG.REST_API_KEY}`
            },
            body: JSON.stringify(notificationData)
        });
        
        const result = await response.json();
        
        if (result.id) {
            console.log(`✅ Notification envoyée avec succès (ID: ${result.id})`);
            
            // Sauvegarder dans Firestore pour historique
            await saveNotificationHistory(userId, title, message, type, result.id);
            
            return true;
        } else {
            console.error('❌ Erreur OneSignal:', result.errors || result);
            return false;
        }
        
    } catch (error) {
        console.error('💥 Erreur envoi notification:', error);
        return false;
    }
}

// Couleur de notification selon le type
function getNotificationColor(type) {
    const colors = {
        'recharge': '28A745',      // Vert
        'transfer_sent': '007BFF', // Bleu
        'transfer_received': 'FF6B35', // Orange
        'welcome': '6F42C1',       // Violet
        'error': 'DC3545',         // Rouge
        'info': '17A2B8'           // Cyan
    };
    return colors[type] || '007BFF';
}

// Notification de bienvenue
async function sendWelcomeNotification(userId) {
    try {
        const userDoc = await db.collection('users').doc(userId).get();
        if (!userDoc.exists) return false;
        
        const userData = userDoc.data();
        const title = "🎉 Bienvenue sur FLEX !";
        const message = `Bonjour ${userData.username || 'Utilisateur'} ! Vos notifications sont maintenant activées.`;
        
        return await sendNotification(userId, title, message, 'welcome');
    } catch (error) {
        console.error('❌ Erreur notification bienvenue:', error);
        return false;
    }
}

// Notification de rechargement
async function sendRechargeNotification(userId, amount, newBalance) {
    try {
        const userDoc = await db.collection('users').doc(userId).get();
        if (!userDoc.exists) return false;
        
        const userData = userDoc.data();
        const title = "💳 Rechargement Réussi";
        const message = `Bonjour ${userData.username || 'Utilisateur'},\nVous avez rechargé ${amount} FCFA.\nNouveau solde: ${newBalance} FCFA`;
        
        return await sendNotification(userId, title, message, 'recharge', {
            amount: amount,
            newBalance: newBalance
        });
    } catch (error) {
        console.error('❌ Erreur notification rechargement:', error);
        return false;
    }
}

// Notification de transfert envoyé
async function sendTransferSentNotification(senderId, recipientPhone, amount, recipientName) {
    try {
        const senderDoc = await db.collection('users').doc(senderId).get();
        if (!senderDoc.exists) return false;
        
        const senderData = senderDoc.data();
        const title = "✅ Transfert Effectué";
        const message = `${senderData.username || 'Vous'}, vous avez transféré ${amount} FCFA à ${recipientName} (${recipientPhone})`;
        
        return await sendNotification(senderId, title, message, 'transfer_sent', {
            amount: amount,
            recipientPhone: recipientPhone,
            recipientName: recipientName
        });
    } catch (error) {
        console.error('❌ Erreur notification transfert envoyé:', error);
        return false;
    }
}

// Notification de transfert reçu
async function sendTransferReceivedNotification(recipientId, senderPhone, amount, senderName) {
    try {
        const title = "💸 Transfert Reçu";
        const message = `Vous avez reçu ${amount} FCFA de ${senderName} (${senderPhone})`;
        
        return await sendNotification(recipientId, title, message, 'transfer_received', {
            amount: amount,
            senderPhone: senderPhone,
            senderName: senderName
        });
    } catch (error) {
        console.error('❌ Erreur notification transfert reçu:', error);
        return false;
    }
}

// Notification bonus code promo
async function sendPromoBonusNotification(userId, promoCode, bonusAmount) {
    try {
        const userDoc = await db.collection('users').doc(userId).get();
        if (!userDoc.exists) return false;
        
        const userData = userDoc.data();
        const title = "🎁 Bonus Code Promo !";
        const message = `Félicitations ${userData.username || 'Utilisateur'} !\nVous avez reçu ${bonusAmount} FCFA pour avoir utilisé le code promo ${promoCode}`;
        
        return await sendNotification(userId, title, message, 'recharge', {
            promoCode: promoCode,
            bonusAmount: bonusAmount
        });
    } catch (error) {
        console.error('❌ Erreur notification bonus promo:', error);
        return false;
    }
}

// Notification parrainage code promo
async function sendPromoReferralNotification(ownerId, promoCode, referralAmount, referredUser) {
    try {
        const ownerDoc = await db.collection('users').doc(ownerId).get();
        if (!ownerDoc.exists) return false;
        
        const ownerData = ownerDoc.data();
        const title = "👥 Parrainage Réussi !";
        const message = `Bravo ${ownerData.username || 'Parrain'} !\n${referredUser} a utilisé votre code promo ${promoCode}\nVous recevez ${referralAmount} FCFA de commission`;
        
        return await sendNotification(ownerId, title, message, 'transfer_received', {
            promoCode: promoCode,
            referralAmount: referralAmount,
            referredUser: referredUser
        });
    } catch (error) {
        console.error('❌ Erreur notification parrainage:', error);
        return false;
    }
}

// Sauvegarder l'historique des notifications
async function saveNotificationHistory(userId, title, message, type, notificationId) {
    try {
        await db.collection('notification_history').add({
            userId: userId,
            title: title,
            message: message,
            type: type,
            notificationId: notificationId,
            sentAt: new Date(),
            read: false
        });
        
        console.log('✅ Historique notification sauvegardé');
    } catch (error) {
        console.error('❌ Erreur sauvegarde historique:', error);
    }
}

// =============================================
// FONCTIONS DE TRANSACTION
// =============================================

async function processRecharge() {
    try {
        if (selectedAmount < 500) {
            showStatus('Le montant minimum est de 500 FCFA', 'error');
            return;
        }
        
        if (selectedAmount > 50000) {
            showStatus('Le montant maximum est de 50 000 FCFA', 'error');
            return;
        }
        
        showStatus(`Rechargement de ${selectedAmount} FCFA en cours...`, 'info');
        
        // Calculer le nouveau solde
        const newBalance = (currentUserData.balance || 0) + selectedAmount;
        
        // Mettre à jour dans Firestore
        await db.collection('users').doc(currentUserData.id).update({
            balance: newBalance,
            lastUpdate: new Date()
        });
        
        // Enregistrer la transaction
        await db.collection('transactions').add({
            userId: currentUserData.id,
            type: 'recharge',
            amount: selectedAmount,
            date: new Date(),
            status: 'completed',
            newBalance: newBalance,
            description: 'Rechargement de compte'
        });
        
        // Mettre à jour localement
        currentUserData.balance = newBalance;
        displayUserInfo();
        
        // ENVOYER LA NOTIFICATION PUSH
        const notificationSent = await sendRechargeNotification(
            currentUserData.id, 
            selectedAmount, 
            newBalance
        );
        
        closeRechargeModal();
        
        if (notificationSent) {
            showStatus(`✅ Rechargement réussi !\n${selectedAmount} FCFA ajoutés.\nNotification envoyée.`, 'success');
        } else {
            showStatus(`✅ Rechargement réussi !\n${selectedAmount} FCFA ajoutés.\nNouveau solde: ${newBalance} FCFA`, 'success');
        }
        
    } catch (error) {
        console.error('❌ Erreur rechargement:', error);
        showStatus('Erreur lors du rechargement', 'error');
    }
}

async function processTransfer() {
    try {
        const recipientPhone = document.getElementById('recipientPhone').value.trim();
        const transferAmount = parseInt(document.getElementById('transferAmount').value);
        
        // Validation
        if (!recipientPhone || !isValidPhone(recipientPhone)) {
            showStatus('Numéro de téléphone invalide', 'error');
            return;
        }
        
        if (!transferAmount || transferAmount < 100) {
            showStatus('Le montant minimum est de 100 FCFA', 'error');
            return;
        }
        
        if (transferAmount > (currentUserData.balance || 0)) {
            showStatus('Solde insuffisant', 'error');
            return;
        }
        
        if (recipientPhone === currentUserData.phone1) {
            showStatus('Vous ne pouvez pas transférer à vous-même', 'error');
            return;
        }
        
        showStatus(`Transfert de ${transferAmount} FCFA en cours...`, 'info');
        
        // Trouver le destinataire
        const recipientSnapshot = await db.collection('users')
            .where('phone1', '==', recipientPhone)
            .get();
            
        if (recipientSnapshot.empty) {
            showStatus('Destinataire non trouvé', 'error');
            return;
        }
        
        const recipientDoc = recipientSnapshot.docs[0];
        const recipientId = recipientDoc.id;
        const recipientData = recipientDoc.data();
        const recipientName = recipientData.username || 'Destinataire';
        
        // Calculer les nouveaux soldes
        const senderNewBalance = (currentUserData.balance || 0) - transferAmount;
        const recipientNewBalance = (recipientData.balance || 0) + transferAmount;
        
        // Transaction batch
        const batch = db.batch();
        
        batch.update(db.collection('users').doc(currentUserData.id), {
            balance: senderNewBalance,
            lastUpdate: new Date()
        });
        
        batch.update(db.collection('users').doc(recipientId), {
            balance: recipientNewBalance,
            lastUpdate: new Date()
        });
        
        await batch.commit();
        
        // Enregistrer les transactions
        await db.collection('transactions').add({
            userId: currentUserData.id,
            type: 'transfer_sent',
            amount: -transferAmount,
            recipientPhone: recipientPhone,
            recipientName: recipientName,
            date: new Date(),
            status: 'completed',
            newBalance: senderNewBalance,
            description: `Transfert à ${recipientName} (${recipientPhone})`
        });
        
        await db.collection('transactions').add({
            userId: recipientId,
            type: 'transfer_received',
            amount: transferAmount,
            senderPhone: currentUserData.phone1,
            senderName: currentUserData.username,
            date: new Date(),
            status: 'completed',
            newBalance: recipientNewBalance,
            description: `Transfert de ${currentUserData.username} (${currentUserData.phone1})`
        });
        
        // Mettre à jour localement
        currentUserData.balance = senderNewBalance;
        displayUserInfo();
        
        // ENVOYER LES NOTIFICATIONS PUSH
        const senderNotificationSent = await sendTransferSentNotification(
            currentUserData.id, 
            recipientPhone, 
            transferAmount, 
            recipientName
        );
        
        const recipientNotificationSent = await sendTransferReceivedNotification(
            recipientId,
            currentUserData.phone1,
            transferAmount,
            currentUserData.username
        );
        
        closeTransferModal();
        
        // Message de succès
        let successMessage = `✅ Transfert réussi !\n${transferAmount} FCFA à ${recipientName}`;
        
        if (senderNotificationSent && recipientNotificationSent) {
            successMessage += '\n📱 Notifications envoyées aux deux parties';
        } else if (senderNotificationSent) {
            successMessage += '\n📱 Notification envoyée';
        } else if (recipientNotificationSent) {
            successMessage += '\n📱 Notification envoyée au destinataire';
        }
        
        successMessage += `\nVotre nouveau solde: ${senderNewBalance} FCFA`;
        
        showStatus(successMessage, 'success');
        
    } catch (error) {
        console.error('❌ Erreur transfert:', error);
        showStatus('Erreur lors du transfert', 'error');
    }
}

// =============================================
// FONCTIONS DE BASE
// =============================================

function navigateTo(page) {
    document.body.style.opacity = '0.7';
    document.body.style.transition = 'opacity 0.3s ease';
    
    setTimeout(() => {
        window.location.href = page;
    }, 300);
}

function generatePromoCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 5; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

function generateQRCode(userId, promoCode) {
    const qrContainer = document.getElementById('qrCode');
    if (!qrContainer) return;
    
    qrContainer.innerHTML = '';
    
    const qrData = JSON.stringify({
        userId: userId,
        promoCode: promoCode,
        type: 'flex_wallet',
        timestamp: Date.now()
    });
    
    const qr = qrcode(0, 'M');
    qr.addData(qrData);
    qr.make();
    
    qrContainer.innerHTML = qr.createImgTag(4);
}

async function loadUserData() {
    try {
        const userId = localStorage.getItem('currentUserId');
        
        if (!userId) {
            navigateTo('ConnexionUser.html');
            return;
        }

        const userDoc = await db.collection('users').doc(userId).get();
        
        if (!userDoc.exists) {
            throw new Error('Utilisateur non trouvé');
        }

        currentUserData = userDoc.data();
        currentUserData.id = userId;
        
        displayUserInfo();
        await setupPromoCode();
        generateQRCode(userId, currentUserData.promoCode);
        loadTransactions();
        
    } catch (error) {
        console.error('❌ Erreur chargement données:', error);
        showStatus('Erreur de chargement', 'error');
    }
}

function displayUserInfo() {
    if (!currentUserData) return;
    
    const balanceElement = document.getElementById('cardBalance');
    if (balanceElement) {
        balanceElement.textContent = `${currentUserData.balance || 0} FCFA`;
    }
    
    const userNameElement = document.getElementById('cardUserName');
    if (userNameElement) {
        userNameElement.textContent = currentUserData.username || 'Utilisateur';
    }
    
    const userPhoneElement = document.getElementById('cardUserPhone');
    if (userPhoneElement) {
        userPhoneElement.textContent = currentUserData.phone1 || '+225 00 00 00 00';
    }
}

async function setupPromoCode() {
    if (!currentUserData.promoCode) {
        currentUserData.promoCode = generatePromoCode();
        
        await db.collection('users').doc(currentUserData.id).update({
            promoCode: currentUserData.promoCode,
            promoCodeGeneratedAt: new Date()
        });
    }
    
    const promoCodeElement = document.getElementById('promoCode');
    if (promoCodeElement) {
        promoCodeElement.textContent = currentUserData.promoCode;
    }
}

async function loadTransactions() {
    try {
        const transactionsList = document.getElementById('transactionsList');
        if (!transactionsList) return;
        
        transactionsList.innerHTML = `
            <div class="no-transactions">
                <i class="fas fa-receipt"></i>
                <p>Aucune transaction</p>
                <small>Vos transactions apparaîtront ici</small>
            </div>
        `;
    } catch (error) {
        console.error('❌ Erreur chargement transactions:', error);
    }
}

function showRechargeModal() {
    const modal = document.getElementById('rechargeModal');
    if (modal) {
        modal.classList.add('active');
        selectedAmount = 0;
        document.querySelectorAll('.amount-option').forEach(option => {
            option.classList.remove('selected');
        });
        const customAmount = document.getElementById('customAmount');
        if (customAmount) customAmount.value = '';
    }
}

function closeRechargeModal() {
    const modal = document.getElementById('rechargeModal');
    if (modal) modal.classList.remove('active');
}

function showTransferModal() {
    const modal = document.getElementById('transferModal');
    if (modal) modal.classList.add('active');
}

function closeTransferModal() {
    const modal = document.getElementById('transferModal');
    if (modal) modal.classList.remove('active');
}

async function usePromoCode() {
    try {
        const promoInput = document.getElementById('promoInput');
        if (!promoInput) return;
        
        const enteredCode = promoInput.value.trim().toUpperCase();
        
        if (!enteredCode) {
            showStatus('Veuillez entrer un code promo', 'error');
            return;
        }
        
        if (enteredCode.length !== 5) {
            showStatus('Le code promo doit contenir 5 caractères', 'error');
            return;
        }
        
        if (enteredCode === currentUserData.promoCode) {
            showStatus('Vous ne pouvez pas utiliser votre propre code', 'error');
            return;
        }
        
        const usedPromos = currentUserData.usedPromoCodes || [];
        if (usedPromos.includes(enteredCode)) {
            showStatus('Code promo déjà utilisé', 'error');
            return;
        }
        
        const promoOwnerSnapshot = await db.collection('users')
            .where('promoCode', '==', enteredCode)
            .get();
            
        if (promoOwnerSnapshot.empty) {
            showStatus('Code promo invalide', 'error');
            return;
        }
        
        const promoOwnerDoc = promoOwnerSnapshot.docs[0];
        const promoOwnerData = promoOwnerDoc.data();
        const promoOwnerId = promoOwnerDoc.id;
        const promoOwnerName = promoOwnerData.username || 'Utilisateur';
        
        if (promoOwnerId === currentUserData.id) {
            showStatus('Vous ne pouvez pas utiliser votre propre code', 'error');
            return;
        }
        
        const batch = db.batch();
        
        // Bonus pour l'utilisateur qui utilise le code (50 FCFA)
        const userNewBalance = (currentUserData.balance || 0) + 50;
        batch.update(db.collection('users').doc(currentUserData.id), {
            balance: userNewBalance,
            usedPromoCodes: [...usedPromos, enteredCode],
            lastUpdate: new Date(),
            lastPromoUsed: new Date()
        });
        
        // Commission pour le propriétaire du code (100 FCFA)
        const ownerNewBalance = (promoOwnerData.balance || 0) + 100;
        batch.update(db.collection('users').doc(promoOwnerId), {
            balance: ownerNewBalance,
            referralCount: (promoOwnerData.referralCount || 0) + 1,
            lastUpdate: new Date(),
            lastReferral: new Date()
        });
        
        await batch.commit();
        
        // Enregistrer la transaction pour l'utilisateur
        await db.collection('transactions').add({
            userId: currentUserData.id,
            type: 'promo_bonus',
            amount: 50,
            date: new Date(),
            status: 'completed',
            newBalance: userNewBalance,
            description: `Bonus code promo ${enteredCode} utilisé`,
            promoCode: enteredCode,
            promoOwnerId: promoOwnerId,
            promoOwnerName: promoOwnerName
        });
        
        // Enregistrer la transaction pour le propriétaire
        await db.collection('transactions').add({
            userId: promoOwnerId,
            type: 'promo_referral',
            amount: 100,
            date: new Date(),
            status: 'completed',
            newBalance: ownerNewBalance,
            description: `Commission parrainage: ${currentUserData.username} a utilisé votre code ${enteredCode}`,
            promoCode: enteredCode,
            referredUserId: currentUserData.id,
            referredUserName: currentUserData.username
        });
        
        // Enregistrer l'historique des codes promo utilisés
        await db.collection('promo_history').add({
            promoCode: enteredCode,
            promoOwnerId: promoOwnerId,
            promoOwnerName: promoOwnerName,
            usedById: currentUserData.id,
            usedByName: currentUserData.username,
            userBonus: 50,
            ownerCommission: 100,
            usedAt: new Date(),
            status: 'completed'
        });
        
        // Mettre à jour les données locales
        currentUserData.balance = userNewBalance;
        currentUserData.usedPromoCodes = [...usedPromos, enteredCode];
        displayUserInfo();
        
        // ENVOYER LES NOTIFICATIONS PUSH
        const userNotificationSent = await sendPromoBonusNotification(
            currentUserData.id,
            enteredCode,
            50
        );
        
        const ownerNotificationSent = await sendPromoReferralNotification(
            promoOwnerId,
            enteredCode,
            100,
            currentUserData.username
        );
        
        promoInput.value = '';
        
        // Message de succès
        let successMessage = `✅ Code promo ${enteredCode} utilisé avec succès !\n`;
        successMessage += `🎁 Vous recevez 50 FCFA de bonus\n`;
        successMessage += `👥 ${promoOwnerName} reçoit 100 FCFA de commission\n`;
        successMessage += `💰 Votre nouveau solde: ${userNewBalance} FCFA`;
        
        if (userNotificationSent && ownerNotificationSent) {
            successMessage += '\n📱 Notifications envoyées aux deux parties';
        } else if (userNotificationSent) {
            successMessage += '\n📱 Notification bonus envoyée';
        } else if (ownerNotificationSent) {
            successMessage += '\n📱 Notification parrainage envoyée';
        }
        
        showStatus(successMessage, 'success');
        
    } catch (error) {
        console.error('❌ Erreur code promo:', error);
        showStatus('Erreur lors de l\'utilisation du code', 'error');
    }
}

// =============================================
// FONCTIONS UTILITAIRES
// =============================================

function isValidPhone(phone) {
    if (!phone) return false;
    const cleanPhone = phone.replace(/[^\d]/g, '');
    return cleanPhone.length >= 8 && cleanPhone.length <= 15;
}

function showStatus(message, type) {
    const oldMessages = document.querySelectorAll('.status-message');
    oldMessages.forEach(msg => msg.remove());
    
    const statusEl = document.createElement('div');
    statusEl.className = `status-message ${type}`;
    statusEl.textContent = message;
    
    statusEl.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        padding: 15px 25px;
        border-radius: 12px;
        box-shadow: 0 5px 20px rgba(0,0,0,0.2);
        z-index: 10000;
        font-weight: 600;
        max-width: 90%;
        text-align: center;
        backdrop-filter: blur(10px);
        animation: slideDown 0.3s ease;
        border: 2px solid;
        font-size: 14px;
        line-height: 1.4;
        white-space: pre-line;
    `;
    
    if (type === 'success') {
        statusEl.style.background = 'rgba(40, 167, 69, 0.95)';
        statusEl.style.color = 'white';
        statusEl.style.borderColor = '#28a745';
    } else if (type === 'error') {
        statusEl.style.background = 'rgba(220, 53, 69, 0.95)';
        statusEl.style.color = 'white';
        statusEl.style.borderColor = '#dc3545';
    } else {
        statusEl.style.background = 'rgba(255, 107, 53, 0.95)';
        statusEl.style.color = 'white';
        statusEl.style.borderColor = '#ff6b35';
    }
    
    document.body.appendChild(statusEl);
    
    setTimeout(() => {
        if (statusEl.parentNode) {
            statusEl.style.opacity = '0';
            statusEl.style.transition = 'opacity 0.5s ease';
            setTimeout(() => {
                if (statusEl.parentNode) {
                    statusEl.parentNode.removeChild(statusEl);
                }
            }, 500);
        }
    }, 4000);
}

// =============================================
// ÉVÉNEMENTS ET INITIALISATION
// =============================================

document.addEventListener('click', function(e) {
    if (e.target.classList.contains('amount-option')) {
        document.querySelectorAll('.amount-option').forEach(option => {
            option.classList.remove('selected');
        });
        
        e.target.classList.add('selected');
        selectedAmount = parseInt(e.target.dataset.amount);
        
        const customAmount = document.getElementById('customAmount');
        if (customAmount) customAmount.value = '';
    }
});

const customAmountInput = document.getElementById('customAmount');
if (customAmountInput) {
    customAmountInput.addEventListener('input', function(e) {
        selectedAmount = parseInt(e.target.value) || 0;
        
        document.querySelectorAll('.amount-option').forEach(option => {
            option.classList.remove('selected');
        });
    });
}

document.addEventListener('click', function(e) {
    if (e.target.classList.contains('modal-overlay')) {
        closeRechargeModal();
        closeTransferModal();
    }
});

// Initialisation au chargement
document.addEventListener('DOMContentLoaded', function() {
    console.log('💳 Page Portefeuille FLEX chargée');
    
    // Initialiser OneSignal
    initializeOneSignal();
    
    // Charger les données utilisateur
    loadUserData();
});

// Animation CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes slideDown {
        from {
            opacity: 0;
            transform: translate(-50%, -20px);
        }
        to {
            opacity: 1;
            transform: translate(-50%, 0);
        }
    }
`;
document.head.appendChild(style);