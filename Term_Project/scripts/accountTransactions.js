var DEFAULT_COUNT = 20;   // how many rows to show when no date filter is used

var accountId = null;
var transactions = [];		// newest first, each with .balance (balance after the transaction)

$(document).ready(function(){
	// only run the page if the login is still good
	checkLogin(function(profile){
		accountId = getAccountId(profile);
		if(accountId == null){
			// wrong or missing id in the url, send them back
			window.location.href = "profile.html";
			return;
		}

		// the page is hidden in the html until this runs
		$("body").show();
		$("#username").html(profile.username);

		// both transfer links need the from account so it gets preselected
		$("#transferLink").attr("href", "transfer.html?from=" + accountId);
		$("#transferAction").attr("href", "transfer.html?from=" + accountId);

		// find the account details (type) from the profile
		var bankAccount = null;
		for(var i=0; i<profile.bank_accounts.length; i++){
			if(profile.bank_accounts[i].bank_account_id == accountId)
				bankAccount = profile.bank_accounts[i];
		}
		$("#accountType").html(bankAccount.account_type + " Account");
		$("#accountId").html(accountId);

		loadTransactions();
	});

	$(".logout").click(function(){
		logout();
	});

	$("#filterBtn").click(applyFilter);

	// clear the dates and go back to the latest 20
	$("#resetBtn").click(function(){
		$("#startDate").val("");
		$("#endDate").val("");
		$("#message").html("");
		showTransactions();
	});
});

// Reads ?id=12345 and only accepts accounts that belong to the logged in user.
function getAccountId(profile){
	var id = new URLSearchParams(window.location.search).get("id");
	for(var i=0; i<profile.bank_accounts.length; i++){
		if(String(profile.bank_accounts[i].bank_account_id) == id)
			return profile.bank_accounts[i].bank_account_id;
	}
	return null;
}

// loads the json file for this account and works out the balances
function loadTransactions(){
	$.getJSON("data/transactions_" + accountId + ".json", function(data){
		var list = data.transactions;
		var balance = data.opening_balance;

		// remember the original order in the file, used as a tie breaker
		for(var i=0; i<list.length; i++){
			list[i].order = i;
		}

		// oldest first so the running balance is correct
		list.sort(function(a, b){
			return a.transaction_date.localeCompare(b.transaction_date) || a.order - b.order;
		});

		// walk through and add or take away each amount
		for(i=0; i<list.length; i++){
			if(list[i].transaction_type == "deposit")
				balance += list[i].amount;
			else
				balance -= list[i].amount;
			list[i].balance = balance;
		}

		// newest first for display
		transactions = list.reverse();

		$("#accountBalance").html(money(balance));
		showTransactions();
	}).fail(function(){
		$("#message").html("Unable to load the transactions for this account.");
	});
}

// checks the dates before filtering
function applyFilter(){
	var start = $("#startDate").val();
	var end = $("#endDate").val();

	if(start == "" && end == ""){
		$("#message").html("Please choose a start date, an end date, or both.");
		return;
	}
	if(start != "" && end != "" && start > end){
		$("#message").html("The start date must be before the end date.");
		return;
	}

	$("#message").html("");
	showTransactions(start, end);
}

// builds the table rows, either filtered or the default latest 20
function showTransactions(start, end){
	var filtered = (start || end);
	var rows = [];

	// keep only the rows inside the date range
	for(var i=0; i<transactions.length; i++){
		var d = transactions[i].transaction_date;
		if(start && d < start) continue;
		if(end && d > end) continue;
		rows.push(transactions[i]);
	}

	var total = rows.length;
	if(!filtered)
		rows = rows.slice(0, DEFAULT_COUNT);

	// clear the old rows before adding the new ones
	var tbody = $("#transactions tbody");
	tbody.html("");

	if(rows.length == 0){
		tbody.append("<tr><td colspan='5'>No transactions found.</td></tr>");
	}

	for(i=0; i<rows.length; i++){
		tbody.append(generateRow(rows[i]));
	}

	if(filtered)
		$("#showing").html("Showing " + total + " transaction(s) between the selected dates.");
	else
		$("#showing").html("Showing the latest " + rows.length + " of " + transactions.length + " transactions.");
}

// makes one table row for a transaction
function generateRow(t){
	var tr = document.createElement("tr");
	var isDeposit = (t.transaction_type == "deposit");

	var tdDate = document.createElement("td");
	tdDate.setAttribute("class", "date");
	tdDate.textContent = t.transaction_date;

	var tdDesc = document.createElement("td");
	tdDesc.textContent = t.description;

	var tdType = document.createElement("td");
	tdType.setAttribute("class", "capitalize " + t.transaction_type);
	tdType.textContent = t.transaction_type;

	// plus sign for deposits, minus for withdrawals
	var tdAmount = document.createElement("td");
	tdAmount.setAttribute("class", "amount " + t.transaction_type);
	tdAmount.textContent = (isDeposit ? "+" : "-") + money(t.amount);

	var tdBalance = document.createElement("td");
	tdBalance.setAttribute("class", "amount");
	tdBalance.textContent = money(t.balance);

	tr.appendChild(tdDate);
	tr.appendChild(tdDesc);
	tr.appendChild(tdType);
	tr.appendChild(tdAmount);
	tr.appendChild(tdBalance);
	return tr;
}

// puts a $ and two decimals on a number
function money(n){
	return "$" + n.toFixed(2);
}