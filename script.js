// Store family members and chores
let familyMembers = [];
let chores = [];

// Load data from localStorage when page loads
window.onload = function() {
    if (localStorage.getItem('familyMembers')) {
        familyMembers = JSON.parse(localStorage.getItem('familyMembers'));
        updateFamilyMembersList();
        updateFamilyMembersDropdown();
    }
    
    if (localStorage.getItem('chores')) {
        chores = JSON.parse(localStorage.getItem('chores'));
        updateChoresList();
    }
    
    updateStats();
    checkEmptyStates();
    updateTopStats();
};

// Add a new family member
function addFamilyMember() {
    const nameInput = document.getElementById('familyMemberInput');
    const name = nameInput.value.trim();
    
    if (name) {
        familyMembers.push({ 
            id: Date.now().toString(), 
            name,
            color: getRandomColor()
        });
        nameInput.value = '';
        
        // Save to localStorage
        localStorage.setItem('familyMembers', JSON.stringify(familyMembers));
        
        updateFamilyMembersList();
        updateFamilyMembersDropdown();
        updateStats();
        checkEmptyStates();
        updateTopStats();
    }
}

// Generate a random color for family member
function getRandomColor() {
    const colors = [
        '#6d4c41', '#4e342e', '#8d6e63', '#5d4037', '#3e2723',
        '#689f38', '#558b2f', '#33691e', '#827717', '#f57f17'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
}

// Update the display of family members
function updateFamilyMembersList() {
    const list = document.getElementById('familyMembersList');
    list.innerHTML = '';
    
    familyMembers.forEach(member => {
        const div = document.createElement('div');
        div.className = 'member-item';
        div.innerHTML = `
            <div style="display: flex; align-items: center; gap: 8px;">
                <span style="width: 24px; height: 24px; border-radius: 50%; background-color: ${member.color}"></span>
                <span>${member.name}</span>
            </div>
            <button onclick="removeFamilyMember('${member.id}')" class="btn-danger">
                <i class="fas fa-trash-alt"></i>
            </button>
        `;
        list.appendChild(div);
    });
}

// Update the dropdown for assigning chores
function updateFamilyMembersDropdown() {
    const select = document.getElementById('assignedToSelect');
    
    // Keep the first option and remove others
    select.innerHTML = '<option value="">Who should do this?</option>';
    
    familyMembers.forEach(member => {
        const option = document.createElement('option');
        option.value = member.id;
        option.textContent = member.name;
        select.appendChild(option);
    });
}

// Remove a family member
function removeFamilyMember(id) {
    familyMembers = familyMembers.filter(member => member.id !== id);
    localStorage.setItem('familyMembers', JSON.stringify(familyMembers));
    
    updateFamilyMembersList();
    updateFamilyMembersDropdown();
    
    // Also update chores if they were assigned to this person
    chores = chores.map(chore => {
        if (chore.assignedTo === id) {
            return { ...chore, assignedTo: '' };
        }
        return chore;
    });
    localStorage.setItem('chores', JSON.stringify(chores));
    updateChoresList();
    updateStats();
    checkEmptyStates();
    updateTopStats();
}

// Add a new chore
function addChore() {
    const nameInput = document.getElementById('choreNameInput');
    const assignedToSelect = document.getElementById('assignedToSelect');
    const dueDateInput = document.getElementById('dueDateInput');
    
    const name = nameInput.value.trim();
    const assignedTo = assignedToSelect.value;
    const dueDate = dueDateInput.value;
    
    if (name && assignedTo) {
        const assignedPerson = familyMembers.find(member => member.id === assignedTo);
        
        chores.push({
            id: Date.now().toString(),
            name,
            assignedTo,
            assignedToName: assignedPerson ? assignedPerson.name : '',
            assignedToColor: assignedPerson ? assignedPerson.color : '#cccccc',
            dueDate,
            completed: false,
            completedDate: null,
            dateAdded: new Date().toISOString()
        });
        
        // Reset inputs
        nameInput.value = '';
        assignedToSelect.value = '';
        dueDateInput.value = '';
        
        // Save to localStorage
        localStorage.setItem('chores', JSON.stringify(chores));
        
        updateChoresList();
        updateStats();
        checkEmptyStates();
        updateTopStats();
    }
}

// Update the display of chores
function updateChoresList() {
    const activeList = document.getElementById('choresList');
    const completedList = document.getElementById('completedChoresList');
    activeList.innerHTML = '';
    completedList.innerHTML = '';
    
    // Get today's date for comparison
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Filter active and completed chores
    const activeChores = chores.filter(chore => !chore.completed);
    const completedChores = chores.filter(chore => chore.completed);
    
    // Sort active chores by due date (closest first)
    const sortedActiveChores = [...activeChores].sort((a, b) => {
        if (a.dueDate && b.dueDate) {
            return new Date(a.dueDate) - new Date(b.dueDate);
        }
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return 0;
    });
    
    // Sort completed chores by completion date (newest first)
    const sortedCompletedChores = [...completedChores].sort((a, b) => {
        if (a.completedDate && b.completedDate) {
            return new Date(b.completedDate) - new Date(a.completedDate);
        }
        return 0;
    });
    
    // Render active chores
    sortedActiveChores.forEach(chore => {
        const div = document.createElement('div');
        
        // Check if chore is due soon or overdue
        let choreClass = 'chore-item';
        if (chore.dueDate) {
            const dueDate = new Date(chore.dueDate);
            dueDate.setHours(0, 0, 0, 0);
            
            const timeDiff = dueDate.getTime() - today.getTime();
            const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
            
            if (daysDiff < 0) {
                choreClass += ' overdue';
            } else if (daysDiff <= 2) {
                choreClass += ' due-soon';
            }
        }
        
        div.className = choreClass;
        
        // Format the due date
        let dueDateText = '';
        if (chore.dueDate) {
            const dueDate = new Date(chore.dueDate);
            dueDateText = dueDate.toLocaleDateString();
        }
        
        div.innerHTML = `
            <div class="content">
                <div class="chore-name">${chore.name}</div>
                <div class="chore-meta">
                    <span style="background-color: ${chore.assignedToColor}; color: white" class="person-chip">
                        <i class="fas fa-user"></i> ${chore.assignedToName}
                    </span>
                    ${dueDateText ? `
                        <span>
                            <i class="far fa-calendar-alt"></i> ${dueDateText}
                        </span>
                    ` : ''}
                </div>
            </div>
            <div class="chore-actions">
                <label class="checkbox-container">
                    <input type="checkbox" onchange="toggleChoreCompletion('${chore.id}')">
                </label>
                <button onclick="removeChore('${chore.id}')" class="btn-danger">
                    <i class="fas fa-trash-alt"></i>
                </button>
            </div>
        `;
        activeList.appendChild(div);
    });
    
    // Render completed chores (limit to latest 5)
    const recentCompleted = sortedCompletedChores.slice(0, 5);
    recentCompleted.forEach(chore => {
        const div = document.createElement('div');
        div.className = 'chore-item complete';
        
        // Format the completion date
        let completedDateText = '';
        if (chore.completedDate) {
            const completedDate = new Date(chore.completedDate);
            completedDateText = completedDate.toLocaleDateString();
        }
        
        div.innerHTML = `
            <div class="content">
                <div class="chore-name">${chore.name}</div>
                <div class="chore-meta">
                    <span style="background-color: ${chore.assignedToColor}; color: white" class="person-chip">
                        <i class="fas fa-user"></i> ${chore.assignedToName}
                    </span>
                    ${completedDateText ? `
                        <span>
                            <i class="fas fa-check-circle"></i> Completed ${completedDateText}
                        </span>
                    ` : ''}
                </div>
            </div>
            <button onclick="removeChore('${chore.id}')" class="btn-danger">
                <i class="fas fa-trash-alt"></i>
            </button>
        `;
        completedList.appendChild(div);
    });
}

// Toggle completion status of a chore
function toggleChoreCompletion(id) {
    chores = chores.map(chore => {
        if (chore.id === id) {
            const newStatus = !chore.completed;
            return { 
                ...chore, 
                completed: newStatus,
                completedDate: newStatus ? new Date().toISOString() : null
            };
        }
        return chore;
    });
    
    localStorage.setItem('chores', JSON.stringify(chores));
    updateChoresList();
    updateStats();
    checkEmptyStates();
    updateTopStats();
}

// Remove a chore
function removeChore(id) {
    chores = chores.filter(chore => chore.id !== id);
    localStorage.setItem('chores', JSON.stringify(chores));
    updateChoresList();
    updateStats();
    checkEmptyStates();
    updateTopStats();
}

// Update statistics
function updateStats() {
    const statsContent = document.getElementById('statsContent');
    
    const totalChores = chores.length;
    const completedChores = chores.filter(chore => chore.completed).length;
    const pendingChores = totalChores - completedChores;
    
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
    
    // Calculate completion rate
    const completionRate = totalChores > 0 ? Math.round((completedChores / totalChores) * 100) : 0;
    
    // Calculate chore distribution by person
    const choresByPerson = {};
    familyMembers.forEach(member => {
        choresByPerson[member.id] = {
            name: member.name,
            color: member.color,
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
    
    // Render stats
    let statsHTML = `
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 20px;">
            <div style="text-align: center; padding: 10px; background-color: var(--bg-color); border-radius: 8px;">
                <div style="font-size: 2rem; font-weight: bold; color: var(--primary);">${pendingChores}</div>
                <div>Pending</div>
            </div>
            <div style="text-align: center; padding: 10px; background-color: var(--bg-color); border-radius: 8px;">
                <div style="font-size: 2rem; font-weight: bold; color: var(--success);">${completedChores}</div>
                <div>Completed</div>
            </div>
            <div style="text-align: center; padding: 10px; background-color: var(--bg-color); border-radius: 8px;">
                <div style="font-size: 2rem; font-weight: bold; color: ${overdueChores > 0 ? 'var(--danger)' : 'var(--gray)'};">${overdueChores}</div>
                <div>Overdue</div>
            </div>
        </div>
        <div style="margin-bottom: 15px;">
            <div style="margin-bottom: 5px; display: flex; justify-content: space-between;">
                <span>Completion Rate</span>
                <span>${completionRate}%</span>
            </div>
            <div style="background-color: var(--bg-color); border-radius: 8px; height: 10px; width: 100%;">
                <div style="background-color: var(--success); border-radius: 8px; height: 10px; width: ${completionRate}%;"></div>
            </div>
        </div>
    `;
    
    // Add person distribution if there are family members
    if (Object.keys(choresByPerson).length > 0) {
        statsHTML += `<h3 style="margin-top: 20px; font-size: 1rem;">Chore Distribution</h3>`;
        
        for (const personId in choresByPerson) {
            const person = choresByPerson[personId];
            if (person.total > 0) {
                const completionRate = Math.round((person.completed / person.total) * 100);
                
                statsHTML += `
                    <div style="margin-bottom: 10px;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
                            <div style="display: flex; align-items: center; gap: 5px;">
                                <span style="width: 10px; height: 10px; border-radius: 50%; background-color: ${person.color}"></span>
                                <span>${person.name}</span>
                            </div>
                            <span>${person.completed}/${person.total} (${completionRate}%)</span>
                        </div>
                        <div style="background-color: var(--bg-color); border-radius: 8px; height: 8px; width: 100%;">
                            <div style="background-color: ${person.color}; border-radius: 8px; height: 8px; width: ${completionRate}%;"></div>
                        </div>
                    </div>
                `;
            }
        }
    }
    
    statsContent.innerHTML = statsHTML;
}

// Check for empty states and show/hide them
function checkEmptyStates() {
    const emptyFamilyState = document.getElementById('emptyFamilyState');
    const emptyChoresState = document.getElementById('emptyChoresState');
    const emptyCompletedState = document.getElementById('emptyCompletedState');
    
    if (familyMembers.length > 0) {
        emptyFamilyState.style.display = 'none';
    } else {
        emptyFamilyState.style.display = 'block';
    }
    
    const activeChores = chores.filter(chore => !chore.completed);
    if (activeChores.length > 0) {
        emptyChoresState.style.display = 'none';
    } else {
        emptyChoresState.style.display = 'block';
    }
    
    const completedChores = chores.filter(chore => chore.completed);
    if (completedChores.length > 0) {
        emptyCompletedState.style.display = 'none';
    } else {
        emptyCompletedState.style.display = 'block';
    }
}

// Update stats cards at top
function updateTopStats() {
    document.getElementById('totalChoresStat').textContent = chores.length;
    document.getElementById('completedChoresStat').textContent = chores.filter(chore => chore.completed).length;
    document.getElementById('pendingChoresStat').textContent = chores.filter(chore => !chore.completed).length;
    document.getElementById('membersStat').textContent = familyMembers.length;
}