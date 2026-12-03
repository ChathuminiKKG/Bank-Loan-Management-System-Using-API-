
// =====================================
// CHECK EMPLOYEE LOGIN
// =====================================

async function checkEmployee() {

    const { data: sessionData } =
        await supabaseClient.auth.getSession();

    if (!sessionData.session) {
        window.location.href = "../login.html";
        return null;
    }

    const user = sessionData.session.user;

    const { data: employee, error } =
        await supabaseClient
            .from("users")
            .select("full_name, role")
            .eq("id", user.id)
            .single();

    if (error || !employee ||
        employee.role !== "Bank Employee") {

        await supabaseClient.auth.signOut();
        window.location.href = "../login.html";
        return null;
    }

    return employee;
}


// =====================================
// EMPLOYEE DASHBOARD
// =====================================

async function loadEmployeeDashboard() {

    const message = document.getElementById("employeeMessage");

    const employee = await checkEmployee();

    if (!employee) return;

    document.getElementById("employeeName").textContent =
        employee.full_name;

    const { data: applications, error } =
        await supabaseClient
            .from("loan_applications")
            .select("application_status");

    if (error) {
        message.textContent = "Unable to load applications!";
        console.log(error.message);
        return;
    }

    document.getElementById("totalApplications").textContent =
        applications.length;

    document.getElementById("pendingApplications").textContent =
        applications.filter(a =>
            a.application_status === "Pending"
        ).length;

    document.getElementById("approvedApplications").textContent =
        applications.filter(a =>
            a.application_status === "Approved"
        ).length;

    document.getElementById("rejectedApplications").textContent =
        applications.filter(a =>
            a.application_status === "Rejected"
        ).length;
}


// =====================================
// LOAD ALL APPLICATIONS
// =====================================

let selectedApplication = null;

async function loadAllApplications() {

    const table = document.getElementById("applicationTable");

    if (!table) return;

    const employee = await checkEmployee();

    if (!employee) return;

    table.innerHTML = `
        <tr>
            <td colspan="7">Loading applications...</td>
        </tr>
    `;

    const { data: applications, error } =
        await supabaseClient
            .from("loan_applications")
            .select(`
                id,
                user_id,
                loan_amount,
                repayment_period,
                monthly_income,
                employment_type,
                employer_name,
                application_status,
                applied_at,
                review_note,
                loan_types (
                    loan_name
                )
            `)
            .order("applied_at", { ascending: false });

    if (error) {
        table.innerHTML = `
            <tr>
                <td colspan="7">Unable to load applications.</td>
            </tr>
        `;

        console.log(error.message);
        return;
    }

    if (!applications || applications.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7">No applications found.</td>
            </tr>
        `;
        return;
    }

    // GET CUSTOMER DETAILS

    const userIds = [...new Set(
        applications.map(app => app.user_id)
    )];

    const { data: customers, error: customerError } =
        await supabaseClient
            .from("users")
            .select("id, full_name, email, phone, nic, address")
            .in("id", userIds);

    if (customerError) {
        table.innerHTML = `
            <tr>
                <td colspan="7">Unable to load customer details.</td>
            </tr>
        `;

        console.log(customerError.message);
        return;
    }

    // DISPLAY APPLICATIONS

    table.innerHTML = "";

    applications.forEach(app => {

        const customer = customers.find(
            user => user.id === app.user_id
        );

        const row = document.createElement("tr");

        const values = [
            app.id,
            customer ? customer.full_name : "Unknown",
            app.loan_types ? app.loan_types.loan_name : "Unknown",
            "Rs. " + Number(app.loan_amount).toLocaleString(),
            app.repayment_period + " Months",
            app.application_status
        ];

        values.forEach(value => {

            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);

        });

        // VIEW BUTTON

        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");

        viewButton.textContent = "View";
        viewButton.className = "view-btn";

        viewButton.addEventListener("click", function() {

            showApplicationDetails(app, customer);

        });

        actionCell.appendChild(viewButton);
        row.appendChild(actionCell);

        table.appendChild(row);

    });
}


// =====================================
// SHOW CUSTOMER DETAILS
// =====================================

function showApplicationDetails(app, customer) {

    selectedApplication = app;

    const details = document.getElementById("applicationDetails");

    details.style.display = "block";

    document.getElementById("detailName").textContent =
        customer ? customer.full_name : "Not available";

    document.getElementById("detailEmail").textContent =
        customer ? customer.email : "Not available";

    document.getElementById("detailPhone").textContent =
        customer && customer.phone ? customer.phone : "Not available";

    document.getElementById("detailNIC").textContent =
        customer && customer.nic ? customer.nic : "Not available";

    document.getElementById("detailLoan").textContent =
        app.loan_types ? app.loan_types.loan_name : "Not available";

    document.getElementById("detailAmount").textContent =
        "Rs. " + Number(app.loan_amount).toLocaleString();

    document.getElementById("detailPeriod").textContent =
        app.repayment_period + " Months";

    document.getElementById("detailIncome").textContent =
        "Rs. " + Number(app.monthly_income).toLocaleString();

    document.getElementById("detailEmployment").textContent =
        app.employment_type;

    document.getElementById("detailEmployer").textContent =
        app.employer_name || "Not available";

    document.getElementById("reviewNote").value =
        app.review_note || "";

    const reviewMessage = document.getElementById("reviewMessage");

    reviewMessage.textContent =
        "Current Status: " + app.application_status;

    const approveBtn = document.getElementById("approveBtn");
    const rejectBtn = document.getElementById("rejectBtn");

    const alreadyReviewed = app.application_status !== "Pending";

    approveBtn.disabled = alreadyReviewed;
    rejectBtn.disabled = alreadyReviewed;

    approveBtn.style.opacity = alreadyReviewed ? "0.5" : "1";
    rejectBtn.style.opacity = alreadyReviewed ? "0.5" : "1";

    details.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// =====================================
// APPROVE / REJECT APPLICATION
// =====================================

async function updateApplicationStatus(status) {

    const message = document.getElementById("reviewMessage");

    if (!selectedApplication) {
        message.textContent = "Please select an application first.";
        return;
    }

    if (selectedApplication.application_status !== "Pending") {
        message.textContent = "This application has already been reviewed.";
        return;
    }

    const note = document.getElementById("reviewNote").value.trim();

    const { data: sessionData } =
        await supabaseClient.auth.getSession();

    if (!sessionData.session) {
        window.location.href = "../login.html";
        return;
    }

    const { data, error } = await supabaseClient
        .from("loan_applications")
        .update({
            application_status: status,
            review_note: note,
            reviewed_at: new Date().toISOString()
        })
        .eq("id", selectedApplication.id)
        .eq("application_status", "Pending")
        .select("id")
        .maybeSingle();

    if (error) {
        message.textContent = "Unable to update application.";
        console.log(error.message);
        return;
    }

    if (!data) {
        message.textContent =
            "Application was already reviewed. Please refresh.";
        return;
    }

    message.textContent =
        "Application " + status + " successfully!";

    selectedApplication.application_status = status;

    await loadAllApplications();

    document.getElementById("applicationDetails").style.display =
        "none";

    selectedApplication = null;
}


// =====================================
// BUTTON EVENTS
// =====================================

const approveBtn = document.getElementById("approveBtn");

if (approveBtn) {
    approveBtn.addEventListener("click", function() {
        updateApplicationStatus("Approved");
    });
}

const rejectBtn = document.getElementById("rejectBtn");

if (rejectBtn) {
    rejectBtn.addEventListener("click", function() {
        updateApplicationStatus("Rejected");
    });
}


// =====================================
// LOGOUT
// =====================================

const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {

    logoutBtn.addEventListener("click", async function(e) {

        e.preventDefault();

        await supabaseClient.auth.signOut();

        window.location.href = "../login.html";

    });
}


// =====================================
// RUN PAGE FUNCTIONS
// =====================================

if (document.getElementById("employeeMessage")) {
    loadEmployeeDashboard();
}

if (document.getElementById("applicationTable")) {
    loadAllApplications();
}



// ==================================
// MANAGE LOAN TERMS
// ==================================

const loanForm = document.getElementById("loanForm");

if (loanForm) {

    const loanTable = document.getElementById("loanTable");
    const loanMessage = document.getElementById("loanMessage");

    const loanId = document.getElementById("loanId");
    const loanName = document.getElementById("loanName");
    const loanDescription = document.getElementById("loanDescription");
    const interestRate = document.getElementById("interestRate");
    const minAmount = document.getElementById("minAmount");
    const maxAmount = document.getElementById("maxAmount");
    const repaymentPeriod = document.getElementById("repaymentPeriod");
    const eligibility = document.getElementById("eligibility");

    const saveLoanBtn = document.getElementById("saveLoanBtn");
    const cancelEditBtn = document.getElementById("cancelEditBtn");

    // LOAD LOAN TYPES
    async function loadManageLoanTypes() {

        const { data, error } = await supabaseClient
            .from("loan_types")
            .select("*")
            .order("id", { ascending: true });

        if (error) {
            loanTable.innerHTML =
                `<tr><td colspan="7">Error loading loan types.</td></tr>`;
            return;
        }

        loanTable.innerHTML = "";

        if (data.length === 0) {
            loanTable.innerHTML =
                `<tr><td colspan="7">No loan types found.</td></tr>`;
            return;
        }

        data.forEach(loan => {

            const row = document.createElement("tr");

            const values = [
                loan.id,
                loan.loan_name,
                loan.interest_rate + "%",
                loan.min_amount,
                loan.max_amount,
                loan.repayment_period + " Months"
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value ?? "-";
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");

            const editBtn = document.createElement("button");
            editBtn.textContent = "Edit";
            editBtn.type = "button";
            editBtn.className = "view-btn";

            editBtn.addEventListener("click", () => {
                editLoan(loan);
            });

            const deleteBtn = document.createElement("button");
            deleteBtn.textContent = "Delete";
            deleteBtn.type = "button";
            deleteBtn.className = "delete-btn";

            deleteBtn.addEventListener("click", () => {
                deleteLoan(loan.id);
            });

            actionCell.appendChild(editBtn);
            actionCell.appendChild(deleteBtn);

            row.appendChild(actionCell);

            loanTable.appendChild(row);
        });
    }

    // ADD OR UPDATE LOAN
    loanForm.addEventListener("submit", async function (e) {

        e.preventDefault();

        const loanData = {
            loan_name: loanName.value.trim(),
            description: loanDescription.value.trim(),
            interest_rate: Number(interestRate.value),
            min_amount: Number(minAmount.value),
            max_amount: Number(maxAmount.value),
            repayment_period: Number(repaymentPeriod.value),
            eligibility: eligibility.value.trim()
        };

        if (loanData.min_amount > loanData.max_amount) {
            loanMessage.textContent =
                "Minimum amount cannot be greater than maximum amount.";
            return;
        }

        saveLoanBtn.disabled = true;
        loanMessage.textContent = "Saving...";

        let result;

        if (loanId.value) {

            result = await supabaseClient
                .from("loan_types")
                .update(loanData)
                .eq("id", loanId.value);

        } else {

            result = await supabaseClient
                .from("loan_types")
                .insert([loanData]);

        }

        saveLoanBtn.disabled = false;

        if (result.error) {
            loanMessage.textContent = result.error.message;
            return;
        }

        loanMessage.textContent = "Loan details saved successfully.";

        resetLoanForm();
        loadManageLoanTypes();
    });

    // EDIT LOAN
    function editLoan(loan) {

        loanId.value = loan.id;
        loanName.value = loan.loan_name;
        loanDescription.value = loan.description || "";
        interestRate.value = loan.interest_rate;
        minAmount.value = loan.min_amount;
        maxAmount.value = loan.max_amount;
        repaymentPeriod.value = loan.repayment_period;
        eligibility.value = loan.eligibility || "";

        document.getElementById("formTitle").textContent =
            "Update Loan";

        saveLoanBtn.textContent = "Update Loan";
        cancelEditBtn.style.display = "inline-block";

        loanForm.scrollIntoView({ behavior: "smooth" });
    }

    // DELETE LOAN
    async function deleteLoan(id) {

        const confirmDelete = confirm(
            "Are you sure you want to delete this loan?"
        );

        if (!confirmDelete) {
            return;
        }

        const { error } = await supabaseClient
            .from("loan_types")
            .delete()
            .eq("id", id);

        if (error) {
            loanMessage.textContent = error.message;
            return;
        }

        loanMessage.textContent = "Loan deleted successfully.";

        loadManageLoanTypes();
    }

    // RESET FORM
    function resetLoanForm() {

        loanForm.reset();
        loanId.value = "";

        document.getElementById("formTitle").textContent =
            "Add New Loan";

        saveLoanBtn.textContent = "Add Loan";
        cancelEditBtn.style.display = "none";
    }

    cancelEditBtn.addEventListener("click", resetLoanForm);

    // INITIAL LOAD
    loadManageLoanTypes();
}


// ==================================
// EMPLOYEE PAYMENT DETAILS
// ==================================


// ==================================
// EMPLOYEE PAYMENT DETAILS
// ==================================

const paymentTable = document.getElementById("paymentTable");

if (paymentTable) {

    async function loadEmployeePayments() {

        const paymentMessage =
            document.getElementById("paymentMessage");

        const totalPayments =
            document.getElementById("totalPayments");

        const totalPaymentAmount =
            document.getElementById("totalPaymentAmount");

        const { data: payments, error } = await supabaseClient
            .from("loan_payments")
            .select(`
                id,
                user_id,
                payment_amount,
                payment_date,
                payment_method,
                payment_status,
                slip_path,
                review_note,
                loan_applications (
                    loan_amount,
                    loan_types (loan_name)
                )
            `)
            .order("payment_date", { ascending: false });

        if (error) {
            paymentTable.innerHTML =
                `<tr><td colspan="10">Error loading payments.</td></tr>`;
            paymentMessage.textContent = error.message;
            return;
        }

        const userIds = [...new Set(
            payments.map(payment => payment.user_id)
        )];

        let customers = [];

        if (userIds.length > 0) {

            const { data, error: customerError } = await supabaseClient
                .from("users")
                .select("id, full_name")
                .in("id", userIds);

            if (customerError) {
                paymentMessage.textContent = customerError.message;
                return;
            }

            customers = data || [];
        }

        const customerMap = {};

        customers.forEach(customer => {
            customerMap[customer.id] = customer.full_name;
        });

        paymentTable.innerHTML = "";

        let totalAmount = 0;

        if (payments.length === 0) {

            paymentTable.innerHTML =
                `<tr><td colspan="10">No payment records found.</td></tr>`;

        }

        payments.forEach(payment => {

            totalAmount += Number(payment.payment_amount);

            const row = document.createElement("tr");

            const loan = payment.loan_applications;
            const loanType = loan?.loan_types;

            const values = [
                payment.id,
                customerMap[payment.user_id] || "Unknown",
                loanType?.loan_name || "-",
                "Rs. " + Number(loan?.loan_amount || 0).toLocaleString("en-US"),
                "Rs. " + Number(payment.payment_amount).toLocaleString("en-US"),
                payment.payment_date || "-",
                payment.payment_method || "-"
            ];

            values.forEach(value => {

                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);

            });

            // PAYMENT SLIP
            const slipCell = document.createElement("td");

            const viewSlipBtn = document.createElement("button");

            viewSlipBtn.textContent = "View Slip";
            viewSlipBtn.type = "button";
            viewSlipBtn.className = "view-btn";

            viewSlipBtn.addEventListener("click", async () => {

                const { data, error } = await supabaseClient
                    .storage
                    .from("payment-slips")
                    .createSignedUrl(payment.slip_path, 60);

                if (error) {
                    paymentMessage.textContent = error.message;
                    return;
                }

                window.open(data.signedUrl, "_blank");

            });

            if (payment.slip_path) {
                slipCell.appendChild(viewSlipBtn);
            } else {
                slipCell.textContent = "No Slip";
            }

            row.appendChild(slipCell);

            // STATUS
            const statusCell = document.createElement("td");
            statusCell.textContent = payment.payment_status;
            row.appendChild(statusCell);

            // ACTION
            const actionCell = document.createElement("td");

            if (payment.payment_status === "Pending") {

                const verifyBtn = document.createElement("button");
                verifyBtn.textContent = "Verify";
                verifyBtn.className = "view-btn";
                verifyBtn.type = "button";

                verifyBtn.addEventListener("click", () => {
                    updatePaymentStatus(payment.id, "Verified");
                });

                const rejectBtn = document.createElement("button");
                rejectBtn.textContent = "Reject";
                rejectBtn.className = "delete-btn";
                rejectBtn.type = "button";

                rejectBtn.addEventListener("click", () => {
                    updatePaymentStatus(payment.id, "Rejected");
                });

                actionCell.appendChild(verifyBtn);
                actionCell.appendChild(rejectBtn);

            } else {
                actionCell.textContent = "Reviewed";
            }

            row.appendChild(actionCell);

            paymentTable.appendChild(row);

        });

        totalPayments.textContent = payments.length;

        totalPaymentAmount.textContent =
            "Rs. " + totalAmount.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });

        paymentMessage.textContent = "";
    }

    // VERIFY OR REJECT PAYMENT
    async function updatePaymentStatus(id, status) {

        const confirmUpdate = confirm(
            "Are you sure you want to mark this payment as " + status + "?"
        );

        if (!confirmUpdate) return;

        const { error } = await supabaseClient
            .from("loan_payments")
            .update({
                payment_status: status,
                reviewed_at: new Date().toISOString()
            })
            .eq("id", id)
            .eq("payment_status", "Pending");

        if (error) {
            document.getElementById("paymentMessage").textContent =
                error.message;
            return;
        }

        document.getElementById("paymentMessage").textContent =
            "Payment " + status.toLowerCase() + " successfully.";

        await loadEmployeePayments();
    }

    loadEmployeePayments();
}


        // GET CUSTOMER DETAILS
        const userIds = [...new Set(payments.map(payment => payment.user_id))];

        const { data: customers, error: customerError } = await supabaseClient
            .from("users")
            .select("id, full_name")
            .in("id", userIds);

        if (customerError) {
            paymentMessage.textContent = customerError.message;
            return;
        }

        const customerMap = {};

        customers.forEach(customer => {
            customerMap[customer.id] = customer.full_name;
        });

        paymentTable.innerHTML = "";

        let totalAmount = 0;

        payments.forEach(payment => {

            totalAmount += Number(payment.payment_amount);

            const row = document.createElement("tr");

            const loan = payment.loan_applications;
            const loanType = loan?.loan_types;

            const values = [
                payment.id,
                customerMap[payment.user_id] || "Unknown",
                loanType?.loan_name || "-",
                "Rs. " + Number(loan?.loan_amount || 0).toLocaleString("en-US"),
                "Rs. " + Number(payment.payment_amount).toLocaleString("en-US"),
                payment.payment_date || "-",
                payment.payment_method || "-",
                payment.payment_status || "-"
            ];

            values.forEach(value => {

                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);

            });

            paymentTable.appendChild(row);

        });

        totalPayments.textContent = payments.length;

        totalPaymentAmount.textContent =
            "Rs. " + totalAmount.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });

        paymentMessage.textContent = "";

    }

    loadEmployeePayments();
}
