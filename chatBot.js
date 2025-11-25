// DOM elements
const chatbotContainer = document.getElementById('chatbotContainer');
const chatbotMessages = document.getElementById('chatbotMessages');
const chatbotInput = document.getElementById('chatbotInput');
const sendChatMessage = document.getElementById('sendChatMessage');
const openChatbot = document.getElementById('openChatbot');
const closeChatbot = document.getElementById('closeChatbot');

// Speech recognition setup
let recognition;
try {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
} catch (e) {
    console.log('Speech recognition not supported');
}

// Speech synthesis setup
let speechSynthesis = window.speechSynthesis;
let voice = null;
let isVoiceEnabled = true;

// Load available voices
function loadVoices() {
    voice = speechSynthesis.getVoices().find(v => v.lang.includes('en'));
}
// Call once at startup
loadVoices();

// If voices change, reload them
speechSynthesis.onvoiceschanged = loadVoices;

// Chatbot state
let chatbotState = {
    currentMenu: 'main',
    awaitingConfirmation: false,
    confirmationAction: null,
    pendingChore: null
};

// Gemini API integration
let useGeminiAPI = false; // Flag to control which bot is active
const GEMINI_API_KEY = "AIzaSyBFzI5gfjCNJsPPCnuDkyXwX3IDIH5AsgQ"; 
const MODEL_NAME = "gemini-1.5-flash";

// Initialize chatbot
function initChatbot() {
    // Event listeners
    openChatbot.addEventListener('click', toggleChatbot);
    closeChatbot.addEventListener('click', toggleChatbot);
    sendChatMessage.addEventListener('click', sendMessage);
    chatbotInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });

    // Create pinned menu container first
    const pinnedMenu = document.createElement('div');
    pinnedMenu.className = 'pinned-menu';
    pinnedMenu.style.cssText = 'display: flex; gap: 5px; padding: 5px; background: var(--card-bg); border-bottom: 1px solid rgba(0,0,0,0.1);';

    // Voice output toggle button
    const voiceToggleButton = document.createElement('button');
    voiceToggleButton.className = 'btn btn-icon';
    voiceToggleButton.innerHTML = '<i class="fas fa-volume-up"></i>';
    voiceToggleButton.title = 'Toggle voice output';
    voiceToggleButton.addEventListener('click', toggleVoiceOutput);
    pinnedMenu.appendChild(voiceToggleButton);

    // File upload button
    const uploadButton = document.createElement('button');
    uploadButton.className = 'btn btn-icon';
    uploadButton.innerHTML = '<i class="fas fa-paperclip"></i>';
    uploadButton.title = 'Upload file';
    uploadButton.addEventListener('click', () => document.getElementById('fileInput').click());
    pinnedMenu.appendChild(uploadButton);

    // Insert pinned menu before the toggle
    chatbotContainer.insertBefore(pinnedMenu, chatbotMessages);

    // Then add the bot toggle
    addBotToggle();
    addToggleStyles();

    // Create hidden file input
    const fileInput = document.createElement('input'); 
    fileInput.type = 'file';
    fileInput.id = 'fileInput';
    fileInput.style.display = 'none';
    fileInput.accept = 'image/*,.pdf,.txt,.doc,.docx'; // Allowed file types
    fileInput.addEventListener('change', handleFileUpload);
    document.body.appendChild(fileInput);

    // Create voice input button at the bottom
    if (recognition) {
        const voiceButton = document.createElement('button');
        voiceButton.className = 'btn btn-icon voice-input';
        voiceButton.innerHTML = '<i class="fas fa-microphone"></i>';
        voiceButton.title = 'Voice input';
        voiceButton.style.cssText = `
            background-color: #FF8C00;
            color: white;
            border-radius: 50%;
            width: 45px;
            height: 45px;
            border: none;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            box-shadow: 0 2px 5px rgba(0,0,0,0.2);
            margin-right: 10px;
            transition: all 0.3s ease;
        `;
        voiceButton.addEventListener('mouseover', () => {
            voiceButton.style.transform = 'scale(1.1)';
        });
        voiceButton.addEventListener('mouseout', () => {
            voiceButton.style.transform = 'scale(1)';
        });
        voiceButton.addEventListener('click', startVoiceRecognition);

        // Insert voice button before the input field
        chatbotInput.parentNode.insertBefore(voiceButton, chatbotInput);
    }

    // Welcome message
    setTimeout(() => {
        addBotMessage("👋 Hi there! I'm your HomeTask Assistant. How can I help you with your family chores today?");
        showMainMenu();
    }, 500);
}

// Toggle voice output
function toggleVoiceOutput() {
    isVoiceEnabled = !isVoiceEnabled;
    const icon = this.querySelector('i');
    icon.classList.toggle('fa-volume-up');
    icon.classList.toggle('fa-volume-mute');
    
    if (isVoiceEnabled) {
        speak("Voice output enabled");
    }
}

// Speak text
function speak(text) {
    if (!isVoiceEnabled || !speechSynthesis || !voice) return;
    
    // Cancel any ongoing speech
    speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    
    speechSynthesis.speak(utterance);
}

// Toggle chatbot visibility
function toggleChatbot() {
    chatbotContainer.style.display = chatbotContainer.style.display === 'flex' ? 'none' : 'flex';
}

// Add a message to the chat
function addMessage(text, isUser = false) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `chatbot-message ${isUser ? 'user-message' : 'bot-message'}`;
    messageDiv.textContent = text;
    chatbotMessages.appendChild(messageDiv);
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;

    // Speak bot messages
    if (!isUser && isVoiceEnabled) {
        speak(text);
    }
}

// Add a bot message
function addBotMessage(text) {
    addMessage(text, false);
}

// Update the addUserMessage function
function addUserMessage(text) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `chatbot-message user-message`;

    // Check if the text contains an image tag
    if (text.includes('<img')) {
        // Extract image source
        const imgSrc = text.match(/src="([^"]+)"/)[1];
        
        // Create thumbnail container
        const thumbnailContainer = document.createElement('div');
        thumbnailContainer.className = 'message-thumbnail';
        
        // Create thumbnail image
        const thumbnail = document.createElement('img');
        thumbnail.src = imgSrc;
        thumbnail.style.cssText = `
            width: 60px;
            height: 60px;
            object-fit: cover;
            border-radius: 8px;
            cursor: pointer;
        `;

        // Add click handler to show full image
        thumbnail.onclick = () => {
            const fullImage = document.createElement('div');
            fullImage.className = 'fullscreen-image';
            fullImage.innerHTML = `
                <div class="fullscreen-overlay">
                    <img src="${imgSrc}">
                    <button class="close-fullscreen">&times;</button>
                </div>
            `;
            document.body.appendChild(fullImage);
            
            // Close on button click or overlay click
            fullImage.querySelector('.close-fullscreen').onclick = () => fullImage.remove();
            fullImage.onclick = (e) => {
                if (e.target === fullImage) fullImage.remove();
            };
        };

        thumbnailContainer.appendChild(thumbnail);
        messageDiv.appendChild(thumbnailContainer);

        // Add message text if present
        const messageText = text.match(/<p>(.*?)<\/p>/);
        if (messageText && messageText[1]) {
            const textSpan = document.createElement('span');
            textSpan.textContent = messageText[1];
            messageDiv.appendChild(textSpan);
        }
    } else {
        messageDiv.textContent = text;
    }

    chatbotMessages.appendChild(messageDiv);
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
}

// Show typing indicator
function showTypingIndicator() {
    const typingDiv = document.createElement('div');
    typingDiv.className = 'typing-indicator';
    
    if (useGeminiAPI) {
        typingDiv.innerHTML = `
            <span style="width: 8px; height: 8px; background-color: #5f6368; border-radius: 50%; margin: 0 2px; display: inline-block; animation: typingAnimation 1.4s infinite ease-in-out;"></span>
            <span style="width: 8px; height: 8px; background-color: #5f6368; border-radius: 50%; margin: 0 2px; display: inline-block; animation: typingAnimation 1.4s infinite ease-in-out; animation-delay: 0.2s;"></span>
            <span style="width: 8px; height: 8px; background-color: #5f6368; border-radius: 50%; margin: 0 2px; display: inline-block; animation: typingAnimation 1.4s infinite ease-in-out; animation-delay: 0.4s;"></span>
        `;
    } else {
        typingDiv.innerHTML = `
            <span></span>
            <span></span>
            <span></span>
        `;
    }
    
    chatbotMessages.appendChild(typingDiv);
    chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
    return typingDiv;
}

// Remove typing indicator
function removeTypingIndicator(typingDiv) {
    typingDiv.remove();
}

// Send message from user
function sendMessage() {
    const message = chatbotInput.value.trim();
    const fileData = chatbotInput.getAttribute('data-file');
    
    if (message || fileData) {
        if (fileData) {
            // Send both image and message if present
            addUserMessage(`
                <img src="${fileData}" class="image-preview">
                ${message ? `<p>${message}</p>` : ''}
            `);
            
            // Clear preview and data
            const previewContainer = document.querySelector('.preview-container');
            if (previewContainer) previewContainer.remove();
            chatbotInput.removeAttribute('data-file');
        } else {
            // Send just the message
            addUserMessage(message);
        }
        
        chatbotInput.value = '';
        chatbotInput.placeholder = 'Ask me anything...';
        
        if (useGeminiAPI) {
            processGeminiMessage(message, fileData);
        } else {
            processUserInput(message);
        }
    }
}

// Start voice recognition
function startVoiceRecognition() {
    if (!recognition) {
        addBotMessage("Sorry, voice recognition isn't supported in your browser.");
        return;
    }

    const voiceButton = document.querySelector('.voice-input');
    voiceButton.style.backgroundColor = '#ff4444';

    // Create and show listening animation
    const listeningAnimation = document.createElement('div');
    listeningAnimation.className = 'listening-animation';
    listeningAnimation.innerHTML = `
        <i class="fas fa-microphone" style="color: white;"></i>
        <div class="dots">
            <div class="dot"></div>
            <div class="dot"></div>
            <div class="dot"></div>
        </div>
    `;
    document.getElementById('chatbotContainer').appendChild(listeningAnimation);
    
    recognition.start();
    
    recognition.onresult = (event) => {
        const speechResult = event.results[0][0].transcript;
        chatbotInput.value = speechResult;
        voiceButton.style.backgroundColor = '#FF8C00';
        listeningAnimation.remove();
        chatbotInput.focus();
    };
    
    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        voiceButton.style.backgroundColor = '#FF8C00';
        listeningAnimation.remove();
    };

    recognition.onend = () => {
        voiceButton.style.backgroundColor = '#FF8C00';
        if (document.querySelector('.listening-animation')) {
            document.querySelector('.listening-animation').remove();
        }
    };
}

// Process user input
function processUserInput(input) {
    const typing = showTypingIndicator();
    
    setTimeout(() => {
        removeTypingIndicator(typing);
        
        const lowerInput = input.toLowerCase();
        
         // Handle greetings
        if (lowerInput.includes('hi') || lowerInput.includes('hello') || 
            lowerInput.includes('hey') || lowerInput.includes('greetings')) {
            const greetings = [
                "Hello there! 👋 How can I help with your family chores today?",
                "Hi! Ready to tackle some household tasks?",
                "Hey! What can I do for you today?",
                "Greetings! Let's get organized with your family chores."
            ];
            const randomGreeting = greetings[Math.floor(Math.random() * greetings.length)];
            addBotMessage(randomGreeting);
            showMainMenu();
            return;
        }
        // Handle yes/no responses
        if (chatbotState.awaitingConfirmation) {
            handleConfirmation(lowerInput);
            return;
        }
        
        // Process based on current menu
        switch (chatbotState.currentMenu) {
            case 'main':
                handleMainMenu(lowerInput);
                break;
            case 'add_chore':
                handleAddChoreFlow(lowerInput);
                break;
            case 'view_chores':
                handleViewChores(lowerInput);
                break;
            case 'manage_members':
                handleManageMembers(lowerInput);
                break;
            default:
                handleMainMenu(lowerInput);
        }
    }, 1000);
}

// Handle yes/no confirmation
function handleConfirmation(input) {
    if (input.includes('yes') || input.includes('yeah') || input.includes('yep') || input.includes('sure')) {
        if (chatbotState.confirmationAction === 'remove_chore') {
            removeChore(chatbotState.pendingChore);
            addBotMessage("The chore has been removed.");
        } else if (chatbotState.confirmationAction === 'complete_chore') {
            toggleChoreCompletion(chatbotState.pendingChore);
            addBotMessage("The chore has been marked as completed!");
        } else if (chatbotState.confirmationAction === 'remove_member') {
            removeFamilyMember(chatbotState.pendingChore);
            addBotMessage("The family member has been removed.");
        } else if (chatbotState.confirmationAction === 'add_member') {
            chatbotState.currentMenu = 'add_member';
            addBotMessage("What's the name of the new family member?");
        }
    } else {
        addBotMessage("Okay, I won't do that.");
    }
    
    chatbotState.awaitingConfirmation = false;
    chatbotState.confirmationAction = null;
    chatbotState.pendingChore = null;
    
    if (chatbotState.confirmationAction !== 'add_member') {
        showMainMenu();
    }
}

// Show main menu
function showMainMenu() {
    chatbotState.currentMenu = 'main';
    
    addBotMessage("Here's what I can help with:");
    addBotMessage("1️⃣ Add a new chore");
    addBotMessage("2️⃣ View/complete chores");
    addBotMessage("3️⃣ Manage family members");
    addBotMessage("4️⃣ View statistics");
    addBotMessage("Just say the number or what you'd like to do!");
}

// Handle main menu selection
function handleMainMenu(input) {
    if (input.includes('1') || input.includes('add') || input.includes('new')) {
        startAddChoreFlow();
    } else if (input.includes('2') || input.includes('view') || input.includes('complete') || input.includes('chores')) {
        showChoresMenu();
    } else if (input.includes('3') || input.includes('manage') || input.includes('member') || input.includes('family')) {
        showManageMembersMenu();
    } else if (input.includes('4') || input.includes('stat') || input.includes('progress')) {
        showStatistics();
    } else {
        addBotMessage("I'm not sure what you mean. Here's the main menu again:");
        showMainMenu();
    }
}

// Start add chore flow
function startAddChoreFlow() {
    chatbotState.currentMenu = 'add_chore';
    chatbotState.pendingChore = {
        name: null,
        assignedTo: null,
        dueDate: null
    };
    
    addBotMessage("Let's add a new chore! What's the name of the chore?");
}

// Handle add chore flow steps
function handleAddChoreFlow(input) {
    if (!chatbotState.pendingChore.name) {
        // First step - get chore name
        chatbotState.pendingChore.name = input;
        
        if (familyMembers.length === 0) {
            addBotMessage("You haven't added any family members yet. Please add family members first.");
            showMainMenu();
            return;
        }
        
        // Show family members to assign to
        let message = "Who should this chore be assigned to? Here are your family members:\n";
        familyMembers.forEach((member, index) => {
            message += `${index + 1}. ${member.name}\n`;
        });
        message += "Please say the number or name of the person.";
        
        addBotMessage(message);
    } else if (!chatbotState.pendingChore.assignedTo) {
        // Second step - assign to family member
        let foundMember = null;
        
        // Check if input is a number
        const numInput = parseInt(input);
        if (!isNaN(numInput)) {
            if (numInput > 0 && numInput <= familyMembers.length) {
                foundMember = familyMembers[numInput - 1];
            }
        } else {
            // Search by name
            foundMember = familyMembers.find(member => 
                member.name.toLowerCase().includes(input)
            );
        }
        
        if (foundMember) {
            chatbotState.pendingChore.assignedTo = foundMember.id;
            chatbotState.pendingChore.assignedToName = foundMember.name;
            addBotMessage(`Great! ${foundMember.name} will be responsible for "${chatbotState.pendingChore.name}". When is this due? (Say "none" if no due date)`);
        } else {
            addBotMessage("I couldn't find that family member. Please try again.");
        }
    } else {
        // Third step - due date
        if (input.includes('none') || input.includes('no date')) {
            addBotMessage(`Okay, no due date for "${chatbotState.pendingChore.name}".`);
            addChoreFromChatbot();
        } else {
            // Try to parse date from input
            const date = parseDateFromInput(input);
            if (date) {
                chatbotState.pendingChore.dueDate = date;
                addBotMessage(`Got it! Due date set to ${formatDate(new Date(date))}.`);
                addChoreFromChatbot();
            } else {
                addBotMessage("I couldn't understand that date. Please try again (e.g., 'tomorrow', 'next Monday', or 'June 5th').");
            }
        }
    }
}

// Add chore from chatbot input
function addChoreFromChatbot() {
    const chore = chatbotState.pendingChore;
    
    chores.push({
        id: Date.now().toString(),
        name: chore.name,
        assignedTo: chore.assignedTo,
        assignedToName: chore.assignedToName,
        assignedToColor: familyMembers.find(m => m.id === chore.assignedTo)?.color || '#cccccc',
        dueDate: chore.dueDate,
        completed: false,
        completedDate: null,
        dateAdded: new Date().toISOString()
    });
    
    localStorage.setItem('chores', JSON.stringify(chores));
    updateChoresList();
    updateStats();
    checkEmptyStates();
    
    addBotMessage(`"${chore.name}" has been added to the chore list!`);
    showMainMenu();
}

// Show chores menu
function showChoresMenu() {
    chatbotState.currentMenu = 'view_chores';
    
    const activeChores = chores.filter(chore => !chore.completed);
    const completedChores = chores.filter(chore => chore.completed);
    
    if (activeChores.length === 0 && completedChores.length === 0) {
        addBotMessage("You don't have any chores yet. Would you like to add one?");
        showMainMenu();
        return;
    }
    
    if (activeChores.length > 0) {
        addBotMessage("Here are your active chores:");
        
        // Group by due status
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const overdue = activeChores.filter(chore => {
            if (!chore.dueDate) return false;
            const dueDate = new Date(chore.dueDate);
            dueDate.setHours(0, 0, 0, 0);
            return dueDate < today;
        });
        
        const dueSoon = activeChores.filter(chore => {
            if (!chore.dueDate) return false;
            const dueDate = new Date(chore.dueDate);
            dueDate.setHours(0, 0, 0, 0);
            const timeDiff = dueDate.getTime() - today.getTime();
            const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
            return daysDiff <= 2 && daysDiff >= 0;
        });
        
        const noDueDate = activeChores.filter(chore => !chore.dueDate);
        const other = activeChores.filter(chore => {
            if (!chore.dueDate) return false;
            const dueDate = new Date(chore.dueDate);
            dueDate.setHours(0, 0, 0, 0);
            const timeDiff = dueDate.getTime() - today.getTime();
            const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
            return daysDiff > 2;
        });
        
        if (overdue.length > 0) {
            addBotMessage("🚨 Overdue:");
            overdue.forEach((chore, index) => {
                addBotMessage(`${index + 1}. ${chore.name} (assigned to ${chore.assignedToName}, was due ${formatDate(new Date(chore.dueDate))})`);
            });
        }
        
        if (dueSoon.length > 0) {
            addBotMessage("⚠️ Due soon:");
            dueSoon.forEach((chore, index) => {
                const offset = overdue.length;
                addBotMessage(`${offset + index + 1}. ${chore.name} (assigned to ${chore.assignedToName}, due ${formatDate(new Date(chore.dueDate))})`);
            });
        }
        
        if (noDueDate.length > 0) {
            addBotMessage("📅 No due date:");
            noDueDate.forEach((chore, index) => {
                const offset = overdue.length + dueSoon.length;
                addBotMessage(`${offset + index + 1}. ${chore.name} (assigned to ${chore.assignedToName})`);
            });
        }
        
        if (other.length > 0) {
            addBotMessage("🗓 Upcoming:");
            other.forEach((chore, index) => {
                const offset = overdue.length + dueSoon.length + noDueDate.length;
                addBotMessage(`${offset + index + 1}. ${chore.name} (assigned to ${chore.assignedToName}, due ${formatDate(new Date(chore.dueDate))})`);
            });
        }
        
        addBotMessage("You can say a number to complete a chore, or 'back' to return to the main menu.");
    } else {
        addBotMessage("You don't have any active chores right now. Great job!");
    }
    
    if (completedChores.length > 0) {
        addBotMessage(`\nYou've completed ${completedChores.length} chores recently.`);
    }
}

// Handle view chores actions
function handleViewChores(input) {
    if (input.includes('back') || input.includes('return') || input.includes('main')) {
        showMainMenu();
        return;
    }
    
    const numInput = parseInt(input);
    if (!isNaN(numInput)) {
        const activeChores = chores.filter(chore => !chore.completed);
        if (numInput > 0 && numInput <= activeChores.length) {
            const chore = activeChores[numInput - 1];
            chatbotState.awaitingConfirmation = true;
            chatbotState.confirmationAction = 'complete_chore';
            chatbotState.pendingChore = chore.id;
            addBotMessage(`Do you want to mark "${chore.name}" as completed? (yes/no)`);
            return;
        }
    }
    
    addBotMessage("I didn't understand that. Please say the number of the chore you want to complete, or 'back' to return.");
}

// Show manage members menu
function showManageMembersMenu() {
    chatbotState.currentMenu = 'manage_members';
    
    if (familyMembers.length === 0) {
        addBotMessage("You haven't added any family members yet. Would you like to add one now? (yes/no)");
        chatbotState.awaitingConfirmation = true;
        chatbotState.confirmationAction = 'add_member';
        return;
    }
    
    addBotMessage("Here are your family members:");
    familyMembers.forEach((member, index) => {
        addBotMessage(`${index + 1}. ${member.name}`);
    });
    
    addBotMessage("\nYou can:");
    addBotMessage("1. Add a new member");
    addBotMessage("2. Remove a member");
    addBotMessage("Say 'back' to return to the main menu.");
}

// Handle manage members actions
function handleManageMembers(input) {
    if (input.includes('back') || input.includes('return') || input.includes('main')) {
        showMainMenu();
        return;
    }
    
    if (input.includes('1') || input.includes('add')) {
        addBotMessage("What's the name of the new family member?");
        chatbotState.currentMenu = 'add_member';
    } else if (input.includes('2') || input.includes('remove')) {
        if (familyMembers.length === 0) {
            addBotMessage("You don't have any family members to remove.");
            showManageMembersMenu();
            return;
        }
        
        addBotMessage("Which family member would you like to remove? Say their number or name.");
        chatbotState.currentMenu = 'remove_member';
    } else if (chatbotState.currentMenu === 'add_member') {
        // Adding a new member
        const name = input.trim();
        if (name) {
            familyMembers.push({ 
                id: Date.now().toString(), 
                name,
                color: getRandomColor()
            });
            
            localStorage.setItem('familyMembers', JSON.stringify(familyMembers));
            updateFamilyMembersList();
            updateFamilyMembersDropdown();
            updateStats();
            checkEmptyStates();
            
            addBotMessage(`${name} has been added to your family members!`);
            showManageMembersMenu();
        }
    } else if (chatbotState.currentMenu === 'remove_member') {
        // Removing a member
        let foundMember = null;
        
        // Check if input is a number
        const numInput = parseInt(input);
        if (!isNaN(numInput)) {
            if (numInput > 0 && numInput <= familyMembers.length) {
                foundMember = familyMembers[numInput - 1];
            }
        } else {
            // Search by name
            foundMember = familyMembers.find(member => 
                member.name.toLowerCase().includes(input)
            );
        }
        
        if (foundMember) {
            chatbotState.awaitingConfirmation = true;
            chatbotState.confirmationAction = 'remove_member';
            chatbotState.pendingChore = foundMember.id;
            addBotMessage(`Are you sure you want to remove ${foundMember.name}? This will also unassign any chores they have. (yes/no)`);
        } else {
            addBotMessage("I couldn't find that family member. Please try again.");
        }
    } else {
        addBotMessage("I didn't understand that. Please try again.");
        showManageMembersMenu();
    }
}

// Show statistics
function showStatistics() {
    const totalChores = chores.length;
    const completedChores = chores.filter(chore => chore.completed).length;
    const pendingChores = totalChores - completedChores;
    const completionRate = totalChores > 0 ? Math.round((completedChores / totalChores) * 100) : 0;
    
    // Calculate overdue chores
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const overdueChores = chores.filter(chore => {
        if (chore.completed) return false;
        if (!chore.dueDate) return false;
        
        const dueDate = new Date(chore.dueDate);
        dueDate.setHours(0, 0, 0, 0);
        return dueDate < today;
    }).length;
    
    addBotMessage("Here are your chore statistics:");
    addBotMessage(`✅ Completed: ${completedChores}`);
    addBotMessage(`📝 Pending: ${pendingChores}`);
    addBotMessage(`⏰ Overdue: ${overdueChores}`);
    addBotMessage(`🏆 Completion rate: ${completionRate}%`);
    
    if (familyMembers.length > 0) {
        addBotMessage("\nChore distribution by family member:");
        
        const choresByPerson = {};
        familyMembers.forEach(member => {
            choresByPerson[member.id] = {
                name: member.name,
                total: 0,
                completed: 0
            };
        });
        
        chores.forEach(chore => {
            if (chore.assignedTo && choresByPerson[chore.assignedTo]) {
                choresByPerson[chore.assignedTo].total += 1;
                if (chore.completed) {
                    choresByPerson[chore.assignedTo].completed += 1;
                }
            }
        });
        
        for (const personId in choresByPerson) {
            const person = choresByPerson[personId];
            if (person.total > 0) {
                const personRate = Math.round((person.completed / person.total) * 100);
                addBotMessage(`${person.name}: ${person.completed}/${person.total} (${personRate}%)`);
            }
        }
    }
    
    showMainMenu();
}

// Helper function to parse dates from natural language
function parseDateFromInput(input) {
    const lowerInput = input.toLowerCase();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Handle relative dates
    if (lowerInput.includes('today')) {
        return today.toISOString().split('T')[0];
    }
    
    if (lowerInput.includes('tomorrow')) {
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        return tomorrow.toISOString().split('T')[0];
    }
    
    if (lowerInput.includes('next week')) {
        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);
        return nextWeek.toISOString().split('T')[0];
    }
    
    // Handle day of week
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    for (let i = 0; i < days.length; i++) {
        if (lowerInput.includes(days[i])) {
            const targetDay = i;
            const currentDay = today.getDay();
            let daysToAdd = (targetDay - currentDay + 7) % 7;
            daysToAdd = daysToAdd === 0 ? 7 : daysToAdd; // If today is that day, make it next week
            
            const result = new Date(today);
            result.setDate(result.getDate() + daysToAdd);
            return result.toISOString().split('T')[0];
        }
    }
    
    // Handle month/day formats (simple version)
    const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
                       'july', 'august', 'september', 'october', 'november', 'december'];
    
    for (let i = 0; i < monthNames.length; i++) {
        if (lowerInput.includes(monthNames[i])) {
            // Try to extract day number
            const dayMatch = lowerInput.match(/(\d{1,2})(?:st|nd|rd|th)?/);
            const day = dayMatch ? parseInt(dayMatch[1]) : 1;
            
            const year = today.getFullYear();
            const month = i;
            
            // Check if this date is in the past (then use next year)
            const proposedDate = new Date(year, month, day);
            if (proposedDate < today) {
                proposedDate.setFullYear(year + 1);
            }
            
            return proposedDate.toISOString().split('T')[0];
        }
    }
    
    // Try to parse as "June 5" or "5 June"
    const dateParts = input.split(' ');
    if (dateParts.length === 2) {
        const first = dateParts[0].toLowerCase();
        const second = dateParts[1].toLowerCase();
        
        let month, day;
        
        // Check if first part is month
        const monthIndex = monthNames.findIndex(m => m.startsWith(first));
        if (monthIndex !== -1) {
            month = monthIndex;
            day = parseInt(second.replace(/\D/g, ''));
        } else {
            // Check if second part is month
            const monthIndex = monthNames.findIndex(m => m.startsWith(second));
            if (monthIndex !== -1) {
                month = monthIndex;
                day = parseInt(first.replace(/\D/g, ''));
            }
        }
        
        if (month !== undefined && !isNaN(day)) {
            const year = today.getFullYear();
            const proposedDate = new Date(year, month, day);
            
            // Check if this date is in the past (then use next year)
            if (proposedDate < today) {
                proposedDate.setFullYear(year + 1);
            }
            
            return proposedDate.toISOString().split('T')[0];
        }
    }
    
    // If all else fails, try to parse with Date object
    try {
        const parsedDate = new Date(input);
        if (!isNaN(parsedDate.getTime())) {
            return parsedDate.toISOString().split('T')[0];
        }
    } catch (e) {
        // Ignore
    }
    
    return null;
}

// Helper function to format dates nicely
function formatDate(date) {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

// Helper function to get random color (same as in HTML)
function getRandomColor() {
    const colors = [
        '#4361ee', '#3a0ca3', '#7209b7', '#f72585', '#4cc9f0',
        '#4ade80', '#fb8500', '#023e8a', '#0077b6', '#d62828'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
}

// Add a toggle switch to the chatbot interface
function addBotToggle() {
    const toggleContainer = document.createElement('div');
    toggleContainer.className = 'bot-toggle';
    toggleContainer.style.cssText = 'display: flex; justify-content: center; padding: 8px; background: #f0f0f0; border-bottom: 1px solid #ddd;';
    
    const toggleSwitch = document.createElement('label');
    toggleSwitch.className = 'switch';
    toggleSwitch.style.cssText = 'position: relative; display: inline-block; width: 60px; height: 28px;';
    
    const toggleInput = document.createElement('input');
    toggleInput.type = 'checkbox';
    toggleInput.id = 'botToggle';
    toggleInput.style.cssText = 'opacity: 0; width: 0; height: 0;';
    
    const toggleSlider = document.createElement('span');
    toggleSlider.className = 'slider';
    toggleSlider.style.cssText = 'position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #ccc; transition: .4s; border-radius: 34px;';
    toggleSlider.innerHTML = '<span style="position: absolute; content: \'\'; height: 20px; width: 20px; left: 4px; bottom: 4px; background-color: white; transition: .4s; border-radius: 50%;"></span>';
    
    const toggleLabel = document.createElement('span');
    toggleLabel.textContent = 'HomeTask Bot';
    toggleLabel.style.cssText = 'margin-left: 10px; line-height: 28px;';
    
    toggleSwitch.appendChild(toggleInput);
    toggleSwitch.appendChild(toggleSlider);
    
    toggleContainer.appendChild(toggleSwitch);
    toggleContainer.appendChild(toggleLabel);
    
    chatbotContainer.insertBefore(toggleContainer, chatbotMessages);
    
    // Event listener for toggle
    toggleInput.addEventListener('change', function() {
        useGeminiAPI = this.checked;
        toggleLabel.textContent = useGeminiAPI ? 'Smart Assistant' : 'HomeTask Bot';
        toggleSlider.style.backgroundColor = useGeminiAPI ? '#4285f4' : '#ccc';
        toggleSlider.querySelector('span').style.transform = useGeminiAPI ? 'translateX(32px)' : 'translateX(0)';
        
        // Clear messages and show appropriate welcome message
        chatbotMessages.innerHTML = '';
        if (useGeminiAPI) {
            // Reset history when switching to Gemini
            chatbotState.geminiHistory = [{
                role: 'user',
                parts: [{ text: "You are HomeTask Assistant, a helpful AI for managing family chores. The user is interacting with you through a family chore management app. Keep responses concise and focused on chore management. You can help with adding chores, viewing chores, managing family members, and viewing statistics ,but you can also answer general questions when asked. Keep responses friendly and concise. If the user asks about chores, prioritize that, but feel free to assist with other topics as well." }]
            }];
            addBotMessage("Hello! I'm Smart Bot. How can I help you with your family chores today?");
        } else {
            // Reset to normal state when switching back
            chatbotState.currentMenu = 'main';
            chatbotState.awaitingConfirmation = false;
            chatbotState.confirmationAction = null;
            chatbotState.pendingChore = null;
            addBotMessage("👋 Hi there! I'm your HomeTask Assistant. How can I help you with your family chores today?");
            showMainMenu();
        }
    });
}

// Function to get response from Gemini API
async function getGeminiResponse(history) {
    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    contents: history
                })
            }
        );
        
        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.candidates && data.candidates[0].content.parts[0].text) {
            return data.candidates[0].content.parts[0].text;
        } else {
            return "I couldn't process that request. Please try again.";
        }
    } catch (error) {
        console.error("Error:", error);
        return "Sorry, I'm having trouble responding. Please check your API key and try again.";
    }
}

// Function to process messages for Gemini
async function processGeminiMessage(message, fileData = null) {
    const typing = showTypingIndicator();
    
    try {
        // Add the user message to history
        const userMessage = {
            role: 'user',
            parts: [{ text: message }]
        };
        
        // If there's file data, add it to the parts
        if (fileData) {
            if (typeof fileData === 'string' && fileData.startsWith('data:')) {
                // It's a data URL (image)
                const mimeType = fileData.split(';')[0].split(':')[1];
                const base64Data = fileData.split(',')[1];
                
                userMessage.parts.push({
                    inlineData: {
                        mimeType: mimeType,
                        data: base64Data
                    }
                });
            } else if (typeof fileData === 'string') {
                // It's text content
                userMessage.parts[0].text += `\n[File content]: ${fileData}`;
            }
        }
        
        chatbotState.geminiHistory.push(userMessage);
        
        // Get response from Gemini
        const response = await getGeminiResponse(chatbotState.geminiHistory);
        
        // Add the bot response to history
        chatbotState.geminiHistory.push({
            role: 'model',
            parts: [{ text: response }]
        });
        
        removeTypingIndicator(typing);
        addBotMessage(response);
    } catch (error) {
        removeTypingIndicator(typing);
        addBotMessage("Sorry, I encountered an error processing your request.");
        console.error("Gemini API error:", error);
    }
}

// Add CSS for the toggle and animation
function addToggleStyles() {
    const styleTag = document.createElement('style');
    styleTag.innerHTML = `
        @keyframes typingAnimation {
            0%, 60%, 100% { transform: translateY(0); }
            30% { transform: translateY(-5px); }
        }
        
        .switch .slider span {
            transform: translateX(0);
            transition: .4s;
        }
        
        .bot-toggle input:checked + .slider {
            background-color: #4285f4;
        }
        
        .bot-toggle input:checked + .slider span {
            transform: translateX(32px);
        }
    `;
    document.head.appendChild(styleTag);
}

// Initialize the chatbot when the page loads
document.addEventListener('DOMContentLoaded', initChatbot);

// Handle file uploads
function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (file.type.startsWith('image/')) {
        // Remove existing preview if any
        const existingPreview = document.querySelector('.preview-container');
        if (existingPreview) existingPreview.remove();

        // Create preview container
        const previewContainer = document.createElement('div');
        previewContainer.className = 'preview-container';
        
        // Create image preview
        const preview = document.createElement('img');
        preview.className = 'image-preview';
        preview.title = file.name;
        
        // Create file name label
        const fileLabel = document.createElement('span');
        fileLabel.className = 'file-label';
        fileLabel.textContent = file.name.length > 15 ? 
            file.name.substring(0, 12) + '...' : 
            file.name;
        
        // Create remove button
        const removeBtn = document.createElement('i');
        removeBtn.className = 'fas fa-times remove-preview';
        removeBtn.onclick = (e) => {
            e.stopPropagation();
            previewContainer.remove();
            chatbotInput.removeAttribute('data-file');
            chatbotInput.placeholder = 'Ask me anything...';
        };

        // Read and show image
        const reader = new FileReader();
        reader.onload = (e) => {
            preview.src = e.target.result;
            previewContainer.appendChild(preview);
            previewContainer.appendChild(fileLabel);
            previewContainer.appendChild(removeBtn);
            
            // Add to chatbot input area
            const chatbotInputArea = document.querySelector('.chatbot-input');
            chatbotInputArea.appendChild(previewContainer);
            
            // Store file data
            chatbotInput.setAttribute('data-file', e.target.result);
            chatbotInput.placeholder = 'Add a message (optional)';
        };
        reader.readAsDataURL(file);
    }
}