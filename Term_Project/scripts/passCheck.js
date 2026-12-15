// login check: runs when the Sign In button is clicked
$(document).ready(function () {
    $("#loginBtn").click(function () {
        // trim spaces off the id and username, password stays as typed
        var userId = $.trim($("#userId").val());
        var username = $.trim($("#username").val());
        var password = $("#password").val();

        // user id must be digits only, and nothing can be empty
        if (!/^\d+$/.test(userId) || username === "" || password === "") {
            $("#message").text("Please enter your user ID, username and password.");
            return;
        }

        // ask for the profile file for this user id (AJAX)
        $.getJSON("data/profile_" + userId + ".json")
            .done(function (profile) {
                // compare what the user typed with what is in the file
                if (String(profile.user_id) === userId &&
                    profile.username === username &&
                    profile.password === password) {
                    // good login: save the cookie and go to the profile
                    saveToken(profile.user_id, profile.username);
                    window.location.href = "profile.html";
                } else {
                    loginFailed();
                }
            })
            // file not found or request failed
            .fail(loginFailed);
    });
});

// shows the error and clears the password box
function loginFailed() {
    $("#message").text("Invalid user ID, username, or password.");
    $("#password").val("");
}