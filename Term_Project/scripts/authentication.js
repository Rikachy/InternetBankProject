// Cookie / token helpers shared by every protected page.
// The login page calls saveToken(user_id, username) after the AJAX check succeeds.

// saves the login info in a cookie, valid for 30 min
function saveToken(userId, username){
	var o = {};
	o.user_id = userId;
	o.username = username;
	o.token = makeToken();
	o.expires = Date.now() + 30 * 60 * 1000;
	document.cookie = "token=" + JSON.stringify(o) + "; path=/";
}

// reads the cookie back, returns null if there is no token or it expired
function getToken(){
	if(document.cookie == '')
		return null;

	// cookies come as one string, split them up
	var arr = document.cookie.split("; ");
	for(var i=0; i<arr.length; i++){
		if(arr[i].indexOf("token=") == 0){
			// cut off "token=" and turn the json back into an object
			try{
				var o = JSON.parse(arr[i].substring(6));
			}
			catch(e){
				return null;
			}
			// too old
			if(o.expires < Date.now())
				return null;
			if(!o.token)
				return null;
			return o;
		}
	}
	return null;
}

// clears the cookie by setting an old date, then back to login
function logout(){
	document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
	window.location.href = "login.html";
}

// Confirms the token against profile_{user_id}.json using AJAX.
// Calls onSuccess(profile) if valid, otherwise redirects to the login page.
function checkLogin(onSuccess){
	var token = getToken();
	if(token == null){
		logout();
		return;
	}

	// check the file matches the cookie before letting the page load
	$.getJSON("data/profile_" + token.user_id + ".json", function(profile){
		if(profile.user_id == token.user_id && profile.username == token.username){
			onSuccess(profile);
		}
		else{
			logout();
		}
	}).fail(function(){
		logout();
	});
}

// random-ish string for the token, time + random number in base 36
function makeToken(){
	return Date.now().toString(36) + Math.random().toString(36).substring(2);
}