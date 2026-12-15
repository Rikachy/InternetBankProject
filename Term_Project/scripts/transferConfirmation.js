// confirmation page: shows the details of the transfer saved on the transfer page
$(document).ready(function(){
	// only show the page if the login is valid
	checkLogin(function(profile){
		// the transfer details were saved in sessionStorage on the transfer page
		var transfer = null;
		try{
			transfer = JSON.parse(sessionStorage.getItem("transfer"));
		}
		catch(e){
			transfer = null;
		}

		// no transfer to show, or the accounts are not this user's: back to the profile
		if(transfer == null || !ownsAccount(profile, transfer.from_id) || !ownsAccount(profile, transfer.to_id)){
			window.location.href = "profile.html";
			return;
		}

		$("body").show();
		$("#username").html(profile.username);

		// fill in the From and To details
		$("#fromId").text(transfer.from_id);
		$("#fromType").text(transfer.from_type);
		$("#fromBalance").text(money(transfer.from_new_balance));
		$("#toId").text(transfer.to_id);
		$("#toType").text(transfer.to_type);
		$("#toBalance").text(money(transfer.to_new_balance));
		$("#amount").text(money(transfer.amount));
		$("#date").text(transfer.date);
		$("#code").text(transfer.code);
	});

	$(".logout").click(function(){
		logout();
	});
});

// checks that the account id belongs to the logged in user
function ownsAccount(profile, id){
	for(var i=0; i<profile.bank_accounts.length; i++){
		if(String(profile.bank_accounts[i].bank_account_id) == String(id))
			return true;
	}
	return false;
}

// puts a $ and two decimals
function money(n){
	return "$" + n.toFixed(2);
}