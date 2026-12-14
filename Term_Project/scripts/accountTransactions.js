var DEFAULT_COUNT = 20;

var accountId = null;
var transactions = [];		// newest first, each with .balance (balance after the transaction)

$(document).ready(function(){
	checkLogin(function(profile){
		accountId = getAccountId(profile);
		if(accountId == null){
			window.location.href = "profile.html";
			return;
		}

		$("body").show();
		$("#username").html(profile.username);
		$("#transferLink").attr("href", "transfer.html?from=" + accountId);
		$("#transferAction").attr("href", "transfer.html?from=" + accountId);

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

function loadTransactions(){
	$.getJSON("data/transactions_" + accountId + ".json", function(data){
		var list = data.transactions;
		var balance = data.opening_balance;

		for(var i=0; i<list.length; i++){
			list[i].order = i;
		}

		// oldest first so the running balance is correct
		list.sort(function(a, b){
			return a.transaction_date.localeCompare(b.transaction_date) || a.order - b.order;
		});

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

function showTransactions(start, end){
	var filtered = (start || end);
	var rows = [];

	for(var i=0; i<transactions.length; i++){
		var d = transactions[i].transaction_date;
		if(start && d < start) continue;
		if(end && d > end) continue;
		rows.push(transactions[i]);
	}

	var total = rows.length;
	if(!filtered)
		rows = rows.slice(0, DEFAULT_COUNT);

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

function money(n){
	var sign = n < 0 ? "-" : "";
	return sign + "$" + Math.abs(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
