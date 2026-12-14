// The IDs of the profile files in data/. Add any new users here.
var KNOWN_USER_IDS = [4444, 5555];

$(document).ready(function () {
    $("#loginBtn").click(function () {
        var username = $.trim($("#username").val());
        var password = $("#password").val();

        if (username === "" || password === "") {
            $("#message").text("Please enter your username and password.");
            return;
        }

        // Load every profile file, then find the one that matches
        var requests = KNOWN_USER_IDS.map(loadProfile);

        Promise.all(requests).then(function (profiles) {
            var match = null;
            for (var i = 0; i < profiles.length; i++) {
                if (profiles[i] && profiles[i].username === username &&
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
        });
    });
});

// AJAX request for one profile file. Returns null if the file can't be read.
function loadProfile(userId) {
    return $.getJSON("data/profile_" + userId + ".json").then(null, function () {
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