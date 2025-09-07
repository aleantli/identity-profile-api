
// static/script.js
// Simple JS to call the API endpoints for manual testing.
// Note: This is NOT part of the React app, just standalone JS for quick manual testing.

function getHeaders() {
    return {
        "Authorization": document.getElementById("token").value,
        "Content-Type": "application/json"
    };
}

// Save profile (create-or-update)
function save() {
    const username = document.getElementById("username").value;
    const data = {
        identity_data: {
            legal: document.getElementById("legal").value,
            social: document.getElementById("social").value,
            religious: document.getElementById("religious").value
        },
        preferred_language: "en"
    };
    fetch(`/api/profile/${username}`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(data)
    }).then(res => res.json()).then(data => {
        document.getElementById("output").innerText = JSON.stringify(data, null, 2);
    });
}

// Fetch a single profile
function load() {
    const username = document.getElementById("username").value;
    const context = document.getElementById("context").value;
    fetch(`/api/profile/${username}?context=${context}`, {
        method: "GET",
        headers: getHeaders()
    }).then(res => res.json()).then(data => {
        document.getElementById("output").innerText = JSON.stringify(data, null, 2);
    });
}
