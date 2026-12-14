var accounts = [];		// {id, type, balance} for every account of the logged in user

$(document).ready(function(){
	checkLogin(function(profile){
		$("body").show();
		$("#username").html(profile.username);
		loadAccounts(profile.bank_accounts);
	});

	$(".logout").click(function(){
		logout();
	});

	$("#fromAccount").change(fillToList);
	$("#transferForm").submit(submitTransfer);
});

function loadAccounts(bankAccounts){
	var loaded = 0;

	for(var i=0; i<bankAccounts.length; i++){
		loadAccount(bankAccounts[i], i, function(){
			loaded++;
			if(loaded == bankAccounts.length){
				fillFromList();
			}
		});
	}
}

function loadAccount(bankAccount, index, done){
	$.getJSON("data/transactions_" + bankAccount.bank_account_id + ".json", function(data){
		var balance = data.opening_balance;

		for(var i=0; i<data.transactions.length; i++){
			if(data.transactions[i].transaction_type == "deposit")
				balance += data.transactions[i].amount;
			else
				balance -= data.transactions[i].amount;
		}

		accounts[index] = {
			id: bankAccount.bank_account_id,
			type: bankAccount.account_type,
			balance: Math.round(balance * 100) / 100
		};
		done();
	}).fail(function(){
		$("#message").html("Unable to load account " + bankAccount.bank_account_id + ".");
	});
}

function optionText(a){
	return a.type.charAt(0).toUpperCase() + a.type.slice(1) + " - " + a.id + " (Balance: " + money(a.balance) + ")";
}

function fillFromList(){
	var from = $("#fromAccount");
	from.html("");

	for(var i=0; i<accounts.length; i++){
		var opt = document.createElement("option");
		opt.setAttribute("value", accounts[i].id);
		opt.textContent = optionText(accounts[i]);
		from.append(opt);
	}

	// coming from the account details page: ?from=12345
	var preselected = new URLSearchParams(window.location.search).get("from");
	if(preselected != null && findAccount(preselected) != null){
		from.val(preselected);
	}

	fillToList();
}

// the To list never contains the account chosen in the From list
function fillToList(){
	var fromId = $("#fromAccount").val();
	var to = $("#toAccount");
	to.html("");

	for(var i=0; i<accounts.length; i++){
		if(String(accounts[i].id) == String(fromId))
			continue;

		var opt = document.createElement("option");
		opt.setAttribute("value", accounts[i].id);
		opt.textContent = optionText(accounts[i]);
		to.append(opt);
	}
}

function findAccount(id){
	for(var i=0; i<accounts.length; i++){
		if(String(accounts[i].id) == String(id))
			return accounts[i];
	}
	return null;
}

function submitTransfer(){
	var from = findAccount($("#fromAccount").val());
	var to = findAccount($("#toAccount").val());
	var amount = Math.round(parseFloat($("#amount").val()) * 100) / 100;

	if(from == null || to == null){
		$("#message").html("You need at least two accounts to make a transfer.");
		return false;
	}
	if(from.id == to.id){
		$("#message").html("Please choose two different accounts.");
		return false;
	}
	if(isNaN(amount) || amount <= 0){
		$("#message").html("Please enter an amount greater than 0.");
		return false;
	}
	if(amount > from.balance){
		$("#message").html("Insufficient funds. The balance of the From account is " + money(from.balance) + ".");
		return false;
	}

	// everything the confirmation page (transactionDetails.html) needs
	var transfer = {
		from_id: from.id,
		from_type: from.type,
		from_new_balance: Math.round((from.balance - amount) * 100) / 100,
		to_id: to.id,
		to_type: to.type,
		to_new_balance: Math.round((to.balance + amount) * 100) / 100,
		amount: amount,
		date: new Date().toISOString().substring(0, 10),
		code: makeConfirmationCode()
	};
	sessionStorage.setItem("transfer", JSON.stringify(transfer));

    window.location.href = "transferConfirmation.html";
	return false;
}

function makeConfirmationCode(){
	var code = "FT" + Date.now().toString().slice(-6) + Math.floor(Math.random() * 90 + 10);
	return code;
}

function money(n){
	var sign = n < 0 ? "-" : "";
	return sign + "$" + Math.abs(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
