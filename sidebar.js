// sidebar.js - Updated with logout functionality
document.addEventListener('DOMContentLoaded', function() {
    // Initialize theme immediately
    initializeTheme();
    
    // Set up sidebar
    setupSidebar();
    
    // Set up theme toggle
    setupThemeToggle();
    
    // Check auth state
    checkAuthState();
});

function initializeTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.body.classList.toggle('dark-mode', savedTheme === 'dark');
    updateThemeButton(savedTheme === 'dark');
}

function setupSidebar() {
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('sidebar');
    
    if (sidebarToggle && sidebar) {
        // Set initial state
        const isCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
        sidebar.classList.toggle('collapsed', isCollapsed);
        document.body.classList.toggle('sidebar-collapsed', isCollapsed);
        
        // Toggle functionality
        sidebarToggle.addEventListener('click', function() {
            const willCollapse = !sidebar.classList.contains('collapsed');
            sidebar.classList.toggle('collapsed', willCollapse);
            document.body.classList.toggle('sidebar-collapsed', willCollapse);
            localStorage.setItem('sidebarCollapsed', willCollapse);
        });
    }
}

function setupThemeToggle() {
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', function() {
            const isDarkMode = !document.body.classList.contains('dark-mode');
            document.body.classList.toggle('dark-mode', isDarkMode);
            localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
            updateThemeButton(isDarkMode);
        });
    }
}

function updateThemeButton(isDarkMode) {
    const themeToggle = document.getElementById('themeToggle');
    if (!themeToggle) return;
    
    const icon = themeToggle.querySelector('i');
    const text = themeToggle.querySelector('span');
    
    if (isDarkMode) {
        icon.classList.replace('fa-moon', 'fa-sun');
        if (text) text.textContent = 'Light Mode';
    } else {
        icon.classList.replace('fa-sun', 'fa-moon');
        if (text) text.textContent = 'Dark Mode';
    }
}

function checkAuthState() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const userInfoElement = document.getElementById('userInfo');
    
    if (currentUser && userInfoElement) {
        userInfoElement.innerHTML = `
            <div class="user-profile">
                <i class="fas fa-user-circle"></i>
                <span>${currentUser.name}</span>
            </div>
        `;
    }
}