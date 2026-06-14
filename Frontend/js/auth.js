// auth.js

const USERS = {
  admin: { password: 'admin123', role: 'Admin' },
  user:  { password: 'user123',  role: 'Business User' }
};

document.getElementById('loginForm').addEventListener('submit', function (e) {
  e.preventDefault();
  const u   = document.getElementById('username').value.trim();
  const p   = document.getElementById('password').value;
  const err = document.getElementById('errMsg');

  if (USERS[u] && USERS[u].password === p) {
    sessionStorage.setItem('ifUser', JSON.stringify({ username: u, role: USERS[u].role }));
    window.location.href = 'dashboard.html';
  } else {
    err.textContent = 'Incorrect username or password. Please try again.';
    err.style.display = 'block';
  }
});
