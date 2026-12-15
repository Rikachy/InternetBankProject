// profile page: shows the user info, account list and recent activity
var accounts = [];     // {id, type, balance}
var recent = [];       // every transaction, with the running balance of its account

$(document).ready(function(){
	// only show the page if the login is valid
	checkLogin(function(profile){
		$("body").show();
		$("#username").html(profile.username);
		$("#welcome").html("Welcome back, " + profile.username + "!");
		$("#user_id").html(profile.user_id);
		$("#status").html(profile.account_status);

		loadAccounts(profile.bank_accounts);
	});

	$(".logout").click(function(){
		logout();
	});
});

// loads every account, then builds the tables once they are all done
function loadAccounts(bankAccounts){
	var loaded = 0;

	for(var i=0; i<bankAccounts.length; i++){
		loadAccount(bankAccounts[i], i, function(){
			// count finished accounts, build the tables when the last one is in
			loaded++;
			if(loaded == bankAccounts.length){
				generateAccountList();
				generateRecentActivity();
			}
		});
	}
}

// reads one transactions file and works out the balance
function loadAccount(bankAccount, index, done){
	var url = "data/transactions_" + bankAccount.bank_account_id + ".json";

	$.getJSON(url, function(data){
		var balance = data.opening_balance;
		var transactions = data.transactions;

		// oldest first so the running balance is correct
		transactions.sort(function(a, b){
			return a.transaction_date.localeCompare(b.transaction_date);
		});

		// add or take away each amount, and save the balance after it
		for(var i=0; i<transactions.length; i++){
			if(transactions[i].transaction_type == "deposit")
				balance += transactions[i].amount;
			else
				balance -= transactions[i].amount;

			transactions[i].account_id = bankAccount.bank_account_id;
			transactions[i].balance = balance;
			recent.push(transactions[i]);
		}

		accounts[index] = {
			id: bankAccount.bank_account_id,
			type: bankAccount.account_type,
			balance: balance
		};
		done();
	}).fail(function(){
		$("#accounts").html("<p>Unable to load account " + bankAccount.bank_account_id + ".</p>");
	});
}

// puts a $ and commas on a number, with two decimals
function money(n){
	return "$" + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// builds the account table with a link to each account
function generateAccountList(){
	var table = $("#accounts");
	table.html("");

	var thead = document.createElement("thead");
	thead.innerHTML = "<tr><th>Account Id</th><th>Account Type</th><th class='amount'>Balance (CAD)</th></tr>";
	table.append(thead);

	var tbody = document.createElement("tbody");
	table.append(tbody);

	for(var i=0; i<accounts.length; i++){
		var tr = document.createElement("tr");

		// the account id links to its details page
		var tdId = document.createElement("td");
		var link = document.createElement("a");
		link.setAttribute("href", "accountTransactions.html?id=" + accounts[i].id);
		link.innerHTML = accounts[i].id;
		tdId.appendChild(link);

		var tdType = document.createElement("td");
		tdType.innerHTML = accounts[i].type;
		tdType.setAttribute("class", "capitalize");

		var tdBalance = document.createElement("td");
		tdBalance.innerHTML = money(accounts[i].balance);
		tdBalance.setAttribute("class", "amount");

		tr.appendChild(tdId);
		tr.appendChild(tdType);
		tr.appendChild(tdBalance);
		tbody.appendChild(tr);
	}
}

// shows the latest 5 transactions across all accounts
function generateRecentActivity(){
	// newest first
	recent.sort(function(a, b){
		return b.transaction_date.localeCompare(a.transaction_date);
	});

	var tbody = $("#recent tbody");
	tbody.html("");

	for(var i=0; i<5 && i<recent.length; i++){
		var t = recent[i];
		// withdrawals get a minus sign in front
		var sign = (t.transaction_type == "deposit") ? "" : "-";

		var tr = document.createElement("tr");
		tr.innerHTML = "<td class='date'>" + t.transaction_date + "</td>" +
			"<td>" + t.description + " (" + t.account_id + ")</td>" +
			"<td class='capitalize'>" + t.transaction_type + "</td>" +
			"<td class='amount'>" + sign + money(t.amount) + "</td>" +
			"<td class='amount'>" + money(t.balance) + "</td>";
		tbody.append(tr);
	}
}