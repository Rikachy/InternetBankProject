$(document).ready(function () {
    $("#loginBtn").click(function () {
        var username = $.trim($("#username").val());
        var password = $("#password").val();

        if (username === "" || password === "") {
            $("#message").text("Please enter your username and password.");
            return;
        }

        // 1. Read the list of user IDs from data/us-ers.json
        // 2. Load each profile file with AJAX
        // 3. Find the profile that matches the username and password
        Promise.resolve($.getJSON("data/users.json"))
            .then(function (userIds) {
                return Promise.all(userIds.map(loadProfile));
            })
            .then(function (profiles) {
                var match = null;
                for (var i = 0; i < profiles.length; i++) {
                    if (profiles[i] &&
                        profiles[i].username === username &&
                        profiles[i].password === password) {
                        match = profiles[i];
                        break;
                    }
                }

                if (match) {
                    setSession(String(match.user_id), makeToken());
                    window.location.href = "profile.html";
                } else {
                    loginFailed();
                }
            })
            .catch(loginFailed);
    });
});

// AJAX request for one profile file. Returns null if the file can't be read.
function loadProfile(userId) {
    return Promise.resolve($.getJSON("data/profile_" + userId + ".json"))
        .catch(function () {
            return null;
        });
}

function loginFailed() {
    $("#message").text("Invalid username or password.");
    $("#password").val("");
}

function makeToken() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
}