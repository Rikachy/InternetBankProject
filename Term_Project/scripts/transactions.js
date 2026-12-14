// Load data/transactions_{accountId}.json and add a running balance to each transaction.
// Returns { accountId, currency, transactions } with transactions oldest first.
function loadAccountTransactions(accountId) {
    return $.getJSON("data/transactions_" + accountId + ".json").then(function (data) {
        var balance = Number(data.opening_balance);

        var list = data.transactions.slice().sort(function (a, b) {
            if (a.transaction_date < b.transaction_date) return -1;
            if (a.transaction_date > b.transaction_date) return 1;
            return 0;
        });

        list.forEach(function (t) {
            var amount = Number(t.amount);
            balance += isDeposit(t) ? amount : -amount;
            t.running_balance = balance;
        });

        return {
            accountId: String(data.bank_account_id),
            currency: data.currency,
            transactions: list
        };
    });
}

function isDeposit(t) {
    return t.transaction_type === "deposit";
}

function money(n) {
    return Number(n).toLocaleString("en-CA", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatDate(isoDate) {
    return new Date(isoDate + "T00:00:00").toLocaleDateString("en-CA", {
        year: "numeric",
        month: "short",
        day: "numeric"
    });
}