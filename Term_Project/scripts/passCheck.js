$(document).ready(function () {
    $("#loginBtn").click(function () {
        var userId = $.trim($("#userId").val());
        var username = $.trim($("#username").val());
        var password = $("#password").val();

        if (!/^\d+$/.test(userId) || username === "" || password === "") {
            $("#message").text("Please enter your user ID, username and password.");
            return;
        }

        // AJAX validation against profile_{user_id}.json
        $.getJSON("data/profile_" + userId + ".json")
            .done(function (profile) {
                if (String(profile.user_id) === userId &&
                    profile.username === username &&
                    profile.password === password) {
                    setSession(userId, makeToken());
                    window.location.href = "profile.html";
                } else {
                    loginFailed();
                }
            })
            .fail(loginFailed);
    });
});

function loginFailed() {
    $("#message").text("Invalid user ID, username, or password.");
    $("#password").val("");
}

function makeToken() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
}