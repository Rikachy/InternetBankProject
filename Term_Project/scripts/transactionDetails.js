$(document).ready(function () {
    var session = requireLogin();
    if (!session) return;

    var params = getQueryParams();
    var accountId = params.account;
    var txnId = params.txn;

    $("#logoutLink").click(function (e) {
        e.preventDefault();
        logout();
    });
    $("#printBtn").click(function () {
        window.print();
    });
    $("#backLink, #returnLink").attr("href", "account.html?account=" + accountId);

    if (!accountId || !txnId) {
        showError("No transaction was selected.");
        return;
    }

    // Check that the account belongs to the logged-in user, then load its transactions
    $.getJSON("data/profile_" + session.user_id + ".json")
        .then(function (profile) {
            var owned = profile.bank_accounts.some(function (a) {
                return String(a.bank_account_id) === accountId;
            });
            if (!owned) throw new Error("Account not found");
            return loadAccountTransactions(accountId);
        })
        .then(function (account) {
            var txn = account.transactions.filter(function (t) {
                return t.transaction_id === txnId;
            })[0];
            if (!txn) throw new Error("Transaction not found");
            showDetails(txn, account);
        })
        .fail(function () {
            showError("We couldn't load this transaction.");
        });
});

function showDetails(txn, account) {
    var deposit = isDeposit(txn);
    var sign = deposit ? "+" : "-";
    var colourClass = deposit ? "deposit" : "withdrawal";

    var $summary = $("<div class='account-summary'></div>").append(
        $("<div class='info'></div>").append(
            $("<h2></h2>").text(txn.description),
            $("<span></span>").text(formatDate(txn.transaction_date))
        ),
        $("<div class='balance'></div>").append(
            $("<strong></strong>").append(
                $("<span></span>")
                    .addClass(colourClass)
                    .text(sign + " " + money(txn.amount) + " " + account.currency)
            )
        )
    );

    var $table = $("<table class='details'></table>").append(
        $("<caption></caption>").text("Transaction information"),
        detailRow("Transaction type", deposit ? "Deposit" : "Withdrawal"),
        detailRow("Account", account.accountId),
        detailRow("Transaction ID", txn.transaction_id),
        detailRow("Description", txn.description),
        detailRow("Transaction date", formatDate(txn.transaction_date)),
        detailRow("Running balance", money(txn.running_balance) + " " + account.currency)
    );

    $("#details").empty().append($summary, $table);
}

function detailRow(label, value) {
    return $("<tr></tr>").append(
        $("<th></th>").text(label),
        $("<td></td>").text(value)
    );
}

function getQueryParams() {
    var params = {};
    window.location.search.substring(1).split("&").forEach(function (pair) {
        if (!pair) return;
        var parts = pair.split("=");
        params[decodeURIComponent(parts[0])] = decodeURIComponent(parts[1] || "");
    });
    return params;
}

function showError(text) {
    $("#message").text(text);
}