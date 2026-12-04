
// LOAD CUSTOMER DASHBOARD

async function loadDashboard() {

    const message = document.getElementById("dashboardMessage");

    // CHECK LOGIN
    const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) {
        window.location.href = "../login.html";
        return;
    }

    const currentUser = sessionData.session.user;

    // GET CUSTOMER PROFILE
    const { data: customer, error } = await supabaseClient
        .from("users")
        .select("full_name, email, role")
        .eq("id", currentUser.id)
        .single();

    if (error || !customer) {
        message.textContent = "Customer profile not found!";
        console.log(error);
        return;
    }

    // CHECK ROLE
    if (customer.role !== "Customer") {
        await supabaseClient.auth.signOut();
        window.location.href = "../login.html";
        return;
    }

    // DISPLAY CUSTOMER NAME
    const customerName = document.getElementById("customerName");

if (customerName) {
    customerName.textContent = customer.full_name;
}

    document.getElementById("welcomeName").textContent =
        customer.full_name;

    // GET TOTAL APPLICATIONS
    const totalResult = await supabaseClient
        .from("loan_applications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", currentUser.id);

    // GET PENDING APPLICATIONS
    const pendingResult = await supabaseClient
        .from("loan_applications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", currentUser.id)
        .eq("application_status", "Pending");

    // GET APPROVED APPLICATIONS
    const approvedResult = await supabaseClient
        .from("loan_applications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", currentUser.id)
        .eq("application_status", "Approved");

    // GET TOTAL PAYMENTS
    const paymentResult = await supabaseClient
        .from("loan_payments")
        .select("id", { count: "exact", head: true })
        .eq("user_id", currentUser.id);

    // CHECK ERRORS
    const results = [
        totalResult,
        pendingResult,
        approvedResult,
        paymentResult
    ];

    const failedResult = results.find(result => result.error);

    if (failedResult) {
        message.textContent = "Unable to load dashboard details.";
        console.log(failedResult.error);
        return;
    }

    // DISPLAY DASHBOARD DETAILS
    document.getElementById("totalApplications").textContent =
        totalResult.count ?? 0;

    document.getElementById("pendingLoans").textContent =
        pendingResult.count ?? 0;

    document.getElementById("approvedLoans").textContent =
        approvedResult.count ?? 0;

    document.getElementById("totalPayments").textContent =
        paymentResult.count ?? 0;

}

// LOGOUT

const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {

    logoutBtn.addEventListener("click", async function() {

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert(error.message);
            return;
        }

        window.location.href = "../login.html";

    });

}

// LOAD DASHBOARD
loadDashboard();


// LOAD CUSTOMER PROFILE

async function loadProfile() {

    const message = document.getElementById("profileMessage");

    const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) {
        window.location.href = "../login.html";
        return;
    }

    const user = sessionData.session.user;

    const { data, error } = await supabaseClient
        .from("users")
        .select("*")
        .eq("id", user.id)
        .single();

    if (error) {
        message.textContent = "Unable to load profile!";
        console.log(error.message);
        return;
    }

    document.getElementById("fullName").textContent =
        data.full_name || "Not added";

    document.getElementById("email").textContent =
        data.email || "Not added";

    document.getElementById("phone").value = data.phone || "";
document.getElementById("nic").value = data.nic || "";
document.getElementById("address").value = data.address || "";

    document.getElementById("registeredDate").textContent =
        data.created_at
            ? new Date(data.created_at).toLocaleDateString()
            : "Not available";
}


// RUN PROFILE FUNCTION

if (document.getElementById("profileMessage")) {
    loadProfile();
}



// UPDATE CUSTOMER PROFILE

const saveProfileBtn = document.getElementById("saveProfileBtn");

if (saveProfileBtn) {

    saveProfileBtn.addEventListener("click", async function() {

        const phone = document.getElementById("phone").value.trim();
        const nic = document.getElementById("nic").value.trim();
        const address = document.getElementById("address").value.trim();

        const message = document.getElementById("profileMessage");

        try {

            message.textContent = "Saving...";

            const { data: sessionData, error: sessionError } =
                await supabaseClient.auth.getSession();

            if (sessionError || !sessionData.session) {
                window.location.href = "../login.html";
                return;
            }

            const user = sessionData.session.user;

            const { error } = await supabaseClient
                .from("users")
                .update({
                    phone: phone,
                    nic: nic,
                    address: address
                })
                .eq("id", user.id);

            if (error) throw error;

            message.textContent = "Profile updated successfully!";

        } catch (error) {

            message.textContent = error.message;
            console.log(error);

        }

    });

}


// LOAD LOAN TYPES

async function loadLoanTypes() {

    const container = document.getElementById("loanTypes");
    const message = document.getElementById("loanMessage");

    const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) {
        window.location.href = "../login.html";
        return;
    }

    const { data, error } = await supabaseClient
        .from("loan_types")
        .select("*")
        .order("id");

    if (error) {
        container.innerHTML = "<p>Unable to load loan details.</p>";
        console.log(error.message);
        return;
    }

    if (!data || data.length === 0) {
        container.innerHTML = "<p>No loan types available.</p>";
        return;
    }

    container.innerHTML = "";

    data.forEach(function(loan) {

        container.innerHTML += `
            <div class="loan-card">

                <h3>${loan.loan_name}</h3>

                <p>${loan.description || ""}</p>

                <div class="loan-info">
                    <div>
                        <strong>Interest Rate</strong>
                        <span>${loan.interest_rate}%</span>
                    </div>

                    <div>
                        <strong>Minimum Amount</strong>
                        <span>Rs. ${Number(loan.min_amount).toLocaleString()}</span>
                    </div>

                    <div>
                        <strong>Maximum Amount</strong>
                        <span>Rs. ${Number(loan.max_amount).toLocaleString()}</span>
                    </div>

                    <div>
                        <strong>Repayment Period</strong>
                        <span>${loan.repayment_period} Months</span>
                    </div>
                </div>

                <div class="eligibility">
                    <strong>Eligibility</strong>
                    <p>${loan.eligibility || "Contact the bank for details."}</p>
                </div>

            </div>
        `;

    });

}

if (document.getElementById("loanTypes")) {
    loadLoanTypes();
}


// LOAD LOAN TYPES INTO APPLICATION FORM

async function loadApplicationLoanTypes() {

    const select = document.getElementById("loanType");

    if (!select) return;

    const { data, error } = await supabaseClient
        .from("loan_types")
        .select("id, loan_name, min_amount, max_amount, repayment_period")
        .order("id");

    if (error) {
        document.getElementById("applicationMessage").textContent =
            "Unable to load loan types.";
        console.log(error.message);
        return;
    }

    data.forEach(function(loan) {

        const option = document.createElement("option");

        option.value = loan.id;
        option.textContent = loan.loan_name;

        select.appendChild(option);

    });

}


// SUBMIT LOAN APPLICATION

const loanForm = document.getElementById("loanForm");

if (loanForm) {

    loanForm.addEventListener("submit", async function(e) {

        e.preventDefault();

        const message = document.getElementById("applicationMessage");
        const button = document.getElementById("submitLoanBtn");

        const loanType = document.getElementById("loanType").value;
        const loanAmount = Number(document.getElementById("loanAmount").value);
        const repaymentPeriod = Number(document.getElementById("repaymentPeriod").value);
        const monthlyIncome = Number(document.getElementById("monthlyIncome").value);
        const employmentType = document.getElementById("employmentType").value;
        const employerName = document.getElementById("employerName").value.trim();

        try {

            button.disabled = true;
            message.textContent = "Submitting application...";

            const { data: sessionData, error: sessionError } =
                await supabaseClient.auth.getSession();

            if (sessionError || !sessionData.session) {
                window.location.href = "../login.html";
                return;
            }

            const user = sessionData.session.user;

            const { data: loan, error: loanError } = await supabaseClient
                .from("loan_types")
                .select("min_amount, max_amount, repayment_period")
                .eq("id", loanType)
                .single();

            if (loanError) throw loanError;

            if (
                loanAmount < Number(loan.min_amount) ||
                loanAmount > Number(loan.max_amount)
            ) {
                throw new Error("Please enter an amount within the allowed loan range.");
            }

            if (
                !Number.isInteger(repaymentPeriod) ||
                repaymentPeriod <= 0 ||
                repaymentPeriod > loan.repayment_period
            ) {
                throw new Error("Please enter a valid repayment period.");
            }

            if (!Number.isFinite(monthlyIncome) || monthlyIncome <= 0) {
                throw new Error("Please enter a valid monthly income.");
            }

            const { error } = await supabaseClient
                .from("loan_applications")
                .insert({
                    user_id: user.id,
                    loan_type_id: Number(loanType),
                    loan_amount: loanAmount,
                    repayment_period: repaymentPeriod,
                    monthly_income: monthlyIncome,
                    employment_type: employmentType,
                    employer_name: employerName,
                    application_status: "Pending"
                });

            if (error) throw error;

            message.textContent = "Loan application submitted successfully!";
            loanForm.reset();

        } catch (error) {

            message.textContent = error.message;
            console.log(error);

        } finally {

            button.disabled = false;

        }

    });

}

if (document.getElementById("loanType")) {
    loadApplicationLoanTypes();
}


// LOAD CUSTOMER LOAN STATUS

async function loadLoanStatus() {

    const container = document.getElementById("statusContainer");
    const message = document.getElementById("statusMessage");

    const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) {
        window.location.href = "../login.html";
        return;
    }

    const user = sessionData.session.user;

    const { data, error } = await supabaseClient
        .from("loan_applications")
        .select(`
            id,
            loan_amount,
            repayment_period,
            application_status,
            applied_at,
            review_note,
            loan_types (
                loan_name
            )
        `)
        .eq("user_id", user.id)
        .order("applied_at", { ascending: false });

    if (error) {
        container.innerHTML = "<p>Unable to load applications.</p>";
        console.log(error.message);
        return;
    }

    if (!data || data.length === 0) {
        container.innerHTML = "<p>You have not submitted any loan applications yet.</p>";
        return;
    }

    container.innerHTML = "";

    data.forEach(function(application) {

        const status = application.application_status || "Pending";

        const statusClass = status.toLowerCase().replaceAll(" ", "-");

        const card = document.createElement("div");
        card.className = "status-card";

        const heading = document.createElement("h3");
        heading.textContent = application.loan_types?.loan_name || "Loan";

        const amount = document.createElement("p");
        amount.textContent =
            "Loan Amount: Rs. " +
            Number(application.loan_amount).toLocaleString();

        const period = document.createElement("p");
        period.textContent =
            "Repayment Period: " + application.repayment_period + " Months";

        const date = document.createElement("p");
        date.textContent =
            "Applied Date: " +
            new Date(application.applied_at).toLocaleDateString();

        const statusElement = document.createElement("span");
        statusElement.className = "status-badge " + statusClass;
        statusElement.textContent = status;

        card.append(heading, amount, period, date, statusElement);

        if (application.review_note) {
            const note = document.createElement("p");
            note.className = "review-note";
            note.textContent = "Bank Note: " + application.review_note;
            card.appendChild(note);
        }

        container.appendChild(card);

    });

}

if (document.getElementById("statusContainer")) {
    loadLoanStatus();
}


// LOAD CUSTOMER PAYMENTS

async function loadPayments() {

    const summary = document.getElementById("paymentSummary");
    const table = document.getElementById("paymentTable");

    const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) {
        window.location.href = "../login.html";
        return;
    }

    const user = sessionData.session.user;

    const { data: payments, error } = await supabaseClient
        .from("loan_payments")
        .select(`
            payment_amount,
            payment_date,
            payment_method,
            payment_status,
            loan_applications (
                loan_amount,
                loan_types (
                    loan_name
                )
            )
        `)
        .eq("user_id", user.id)
        .order("payment_date", { ascending: false });

    if (error) {
        summary.textContent = "Unable to load payment details.";
        console.log(error.message);
        return;
    }

    const totalPaid = payments
        .filter(p => p.payment_status === "Paid")
        .reduce((total, p) => total + Number(p.payment_amount), 0);

    const approvedLoansResult = await supabaseClient
        .from("loan_applications")
        .select("loan_amount")
        .eq("user_id", user.id)
        .eq("application_status", "Approved");

    if (approvedLoansResult.error) {
        summary.textContent = "Unable to load loan details.";
        console.log(approvedLoansResult.error.message);
        return;
    }

    const totalLoan = approvedLoansResult.data
        .reduce((total, loan) => total + Number(loan.loan_amount), 0);

    const remaining = Math.max(0, totalLoan - totalPaid);

    summary.innerHTML = `
        <div class="payment-card">
            <h3>Total Loan Amount</h3>
            <h2>Rs. ${totalLoan.toLocaleString()}</h2>
        </div>

        <div class="payment-card">
            <h3>Total Paid</h3>
            <h2>Rs. ${totalPaid.toLocaleString()}</h2>
        </div>

        <div class="payment-card">
            <h3>Remaining Balance</h3>
            <h2>Rs. ${remaining.toLocaleString()}</h2>
        </div>
    `;

    table.innerHTML = "";

    if (payments.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="5">No payment records available.</td>
            </tr>
        `;
        return;
    }

    payments.forEach(function(payment) {

        const row = document.createElement("tr");

        const loanName = payment.loan_applications?.loan_types?.loan_name || "Loan";

        const values = [
            loanName,
            new Date(payment.payment_date).toLocaleDateString(),
            "Rs. " + Number(payment.payment_amount).toLocaleString(),
            payment.payment_method || "Not specified",
            payment.payment_status
        ];

        values.forEach(function(value) {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        table.appendChild(row);

    });

}

if (document.getElementById("paymentSummary")) {
    loadPayments();
}


// CUSTOMER PAYMENT SLIP UPLOAD

const paymentForm = document.getElementById("paymentForm");

if (paymentForm) {

    const applicationSelect = document.getElementById("applicationId");
    const paymentMessage = document.getElementById("paymentFormMessage");
    const uploadButton = document.getElementById("uploadPaymentBtn");

    // LOAD APPROVED LOANS
    async function loadApprovedLoans() {

        const { data: { user } } = await supabaseClient.auth.getUser();

        if (!user) {
            paymentMessage.textContent = "Please login first.";
            return;
        }

        const { data, error } = await supabaseClient
            .from("loan_applications")
            .select(`
                id,
                loan_amount,
                loan_types (
                    loan_name
                )
            `)
            .eq("user_id", user.id)
            .eq("application_status", "Approved");

        if (error) {
            paymentMessage.textContent = error.message;
            return;
        }

        applicationSelect.innerHTML =
            '<option value="">Select Approved Loan</option>';

        data.forEach(loan => {

            const option = document.createElement("option");

            option.value = loan.id;

            option.textContent =
                loan.loan_types.loan_name +
                " - Rs. " +
                Number(loan.loan_amount).toLocaleString("en-US");

            applicationSelect.appendChild(option);

        });

        if (data.length === 0) {
            applicationSelect.innerHTML =
                '<option value="">No approved loans available</option>';
        }
    }

    // SUBMIT PAYMENT
    paymentForm.addEventListener("submit", async function (e) {

        e.preventDefault();

        const { data: { user } } = await supabaseClient.auth.getUser();

        if (!user) {
            paymentMessage.textContent = "Please login first.";
            return;
        }

        const applicationId = applicationSelect.value;
        const amount = Number(
            document.getElementById("paymentAmount").value
        );

        const paymentDate =
            document.getElementById("paymentDate").value;

        const paymentMethod =
            document.getElementById("paymentMethod").value;

        const file =
            document.getElementById("paymentSlip").files[0];

        if (!applicationId || !file) {
            paymentMessage.textContent =
                "Please select a loan and upload a payment slip.";
            return;
        }

        if (amount <= 0 || !Number.isFinite(amount)) {
            paymentMessage.textContent =
                "Please enter a valid payment amount.";
            return;
        }

        if (!paymentDate || !paymentMethod) {
            paymentMessage.textContent =
                "Please complete all payment details.";
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "application/pdf"
        ];

        if (!allowedTypes.includes(file.type)) {
            paymentMessage.textContent =
                "Only JPG, PNG and PDF files are allowed.";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            paymentMessage.textContent =
                "File size must be less than 5 MB.";
            return;
        }

        uploadButton.disabled = true;
        paymentMessage.textContent = "Uploading payment slip...";

        // CREATE UNIQUE FILE PATH
        const fileName =
            Date.now() + "_" + file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

        const filePath = user.id + "/" + fileName;

        // UPLOAD FILE TO SUPABASE STORAGE
        const { error: uploadError } = await supabaseClient
            .storage
            .from("payment-slips")
            .upload(filePath, file, {
                contentType: file.type,
                upsert: false
            });

        if (uploadError) {

            paymentMessage.textContent = uploadError.message;
            uploadButton.disabled = false;
            return;
        }

        // SAVE PAYMENT DETAILS
        const { error: paymentError } = await supabaseClient
            .from("loan_payments")
            .insert([{
                application_id: applicationId,
                user_id: user.id,
                payment_amount: amount,
                payment_date: paymentDate,
                payment_method: paymentMethod,
                payment_status: "Pending",
                slip_path: filePath
            }]);

        uploadButton.disabled = false;

        if (paymentError) {

            paymentMessage.textContent =
                "Payment details could not be saved: " +
                paymentError.message;

            return;
        }

        paymentMessage.textContent =
            "Payment submitted successfully! Waiting for bank verification.";

        paymentForm.reset();

        // REFRESH PAYMENT HISTORY
        if (typeof loadPayments === "function") {
            await loadPayments();
        }

    });

    // INITIAL LOAD
    loadApprovedLoans();
}
