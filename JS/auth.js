
const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async function(e) {

        e.preventDefault();

        const fullName = document.getElementById("fullName").value.trim();
        const role = document.getElementById("role").value;
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        const message = document.getElementById("message");

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match!";
            return;
        }

        if (!fullName || !role || !email || !password) {
            message.textContent = "Please fill all fields!";
            return;
        }

        try {

            message.textContent = "Registering...";

            const { data, error } = await supabaseClient.auth.signUp({
                email: email,
                password: password,
                options: {
                    data: {
                        full_name: fullName,
                        role: role
                    }
                }
            });

            if (error) {
                throw error;
            }

            if (!data.user) {
                throw new Error("User account was not created.");
            }

            if (data.user.identities &&
                data.user.identities.length === 0) {

                throw new Error("This email is already registered!");

            }

            message.textContent =
                "Registration successful! User ID: " + data.user.id +
                ". Check your email for confirmation.";

            registerForm.reset();

        } catch (error) {

            console.error("Registration Error:", error);

            message.textContent = error.message;

        }

    });

}


// LOGIN

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function(e) {

        e.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const message = document.getElementById("message");

        try {

            message.textContent = "Logging in...";

            // LOGIN WITH SUPABASE
            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

            if (error) {
                throw error;
            }

            // GET USER ROLE
            const { data: user, error: profileError } = await supabaseClient
                .from("users")
                .select("full_name, role")
                .eq("id", data.user.id)
                .single();

            if (profileError) {
                throw new Error("User profile not found!");
            }

            // REDIRECT ACCORDING TO ROLE
            if (user.role === "Customer") {

                window.location.href = "customerSide/index.html";

            } 
            else if (user.role === "Bank Employee") {

                window.location.href = "bankSide/index.html";

            } 
            else {

                throw new Error("Invalid user role!");

            }

        } catch (error) {

            message.textContent = error.message;

            console.error(error);

        }

    });

}
