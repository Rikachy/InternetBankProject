// transfer page: fills the From and To lists and checks the transfer before going to the confirmation
var accounts = [];     // {id, type, balance} for every account of the logged in user

$(document).ready(function(){
	// only show the page if the login is valid
	checkLogin(function(profile){
		$("body").show();
		$("#username").html(profile.username);
		loadAccounts(profile.bank_accounts);
	});

	$(".logout").click(function(){
		logout();
	});

	// when the From account changes, the To list needs to change too
	$("#fromAccount").change(fillToList);
	$("#transferForm").submit(submitTransfer);
});

// loads every account, then fills the From list once they are all ready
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

// works out the current balance of one account from its transactions
function loadAccount(bankAccount, index, done){
	$.getJSON("data/transactions_" + bankAccount.bank_account_id + ".json", function(data){
		var balance = data.opening_balance;

		for(var i=0; i<data.transactions.length; i++){
			if(data.transactions[i].transaction_type == "deposit")
				balance += data.transactions[i].amount;
			else
				balance -= data.transactions[i].amount;
		}

		// round to cents so the maths doesn't drift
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

// text shown in the dropdowns, e.g. "Chequing - 12345 (Balance: $5,000.00)"
function optionText(a){
	return a.type.charAt(0).toUpperCase() + a.type.slice(1) + " - " + a.id + " (Balance: " + money(a.balance) + ")";
}

// fills the From list with all accounts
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

// finds an account in the list by its id
function findAccount(id){
	for(var i=0; i<accounts.length; i++){
		if(String(accounts[i].id) == String(id))
			return accounts[i];
	}
	return null;
}

// checks the form, then saves the transfer and goes to the confirmation page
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

	// everything the confirmation page needs, saved in sessionStorage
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

// a short code for the receipt
function makeConfirmationCode(){
	return "FT" + Date.now().toString().slice(-6) + Math.floor(Math.random() * 90 + 10);
}

// puts a $ and two decimals on a number
function money(n){
	return "$" + n.toFixed(2);
}