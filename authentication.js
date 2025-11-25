// authentication.js
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in when loading any page
    checkAuthState();
});

function checkAuthState() {
    try {
        const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
        const isOnAuthPage = window.location.pathname.includes('login.html') || 
                            window.location.pathname.includes('register.html');

        if (!isLoggedIn && !isOnAuthPage) {
            window.location.href = 'login.html';
        } else if (isLoggedIn && isOnAuthPage) {
            window.location.href = 'index.html';
        }
    } catch (error) {
        console.error('Auth state check failed:', error);
        localStorage.clear();
        window.location.href = 'login.html';
    }
}

function loginUser(email, password) {
    // Sanitize inputs
    email = email.trim().toLowerCase();
    
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
        // Don't store sensitive info in localStorage
        const safeUser = {
            id: user.id,
            name: user.name,
            email: user.email
        };
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('currentUser', JSON.stringify(safeUser));
        return true;
    }
    return false;
}

function registerUser(name, email, password) {
    // Input validation
    if (!name || !email || !password) {
        return false;
    }
    
    // Sanitize inputs
    email = email.trim().toLowerCase();
    name = name.trim();
    
    try {
        const users = JSON.parse(localStorage.getItem('users')) || [];
        
        if (users.some(u => u.email === email)) {
            return false;
        }
        
        const newUser = {
            id: Date.now().toString(),
            name,
            email,
            password,
            createdAt: new Date().toISOString()
        };
        
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));
        
        // Store safe user data
        const safeUser = {
            id: newUser.id,
            name: newUser.name,
            email: newUser.email
        };
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('currentUser', JSON.stringify(safeUser));
        return true;
    } catch (error) {
        console.error('Registration failed:', error);
        return false;
    }
}

function logoutUser() {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}