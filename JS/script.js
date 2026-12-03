
// SUPABASE CONNECTION

const SUPABASE_URL = "https://umrbbqkninrbcptdozjq.supabase.co";

const SUPABASE_KEY = "sb_publishable_wo2WhcnCYKzIX9KyxvIGoA_aAYNdC5y";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// CUSTOMER REGISTER

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async function(e) {

        e.preventDefault();

        const fullName = document.getElementById("fullName").value;
        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        const message = document.getElementById("message");

        if (password !== confirmPassword) {
            message.innerText = "Passwords do not match!";
            return;
        }

        const { data, error } = await supabaseClient.auth.signUp({

            email: email,
            password: password,

            options: {
                data: {
                    full_name: fullName
                }
            }

        });

        if (error) {

            message.innerText = error.message;

        } else {

            message.innerText = "Registration successful! Check your email if confirmation is required.";

            registerForm.reset();

        }

    });

}


// USER LOGIN

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function(e) {

        e.preventDefault();

        const email = document.getElementById("loginEmail").value;
        const password = document.getElementById("loginPassword").value;

        const message = document.getElementById("message");

        const { data, error } = await supabaseClient.auth.signInWithPassword({

            email: email,
            password: password

        });

        if (error) {

            message.innerText = error.message;

        } else {

            const { data: profile, error: profileError } =
                await supabaseClient
                    .from("profiles")
                    .select("role")
                    .eq("id", data.user.id)
                    .single();

            if (profileError) {

                message.innerText = "User profile not found.";

                await supabaseClient.auth.signOut();

                return;
            }

            if (profile.role === "customer") {

                window.location.href = "customerSide/index.html";

            } else if (profile.role === "bank_employee") {

                window.location.href = "bankSide/index.html";

            }

        }

    });

}


// LOGOUT

async function logout() {

    await supabaseClient.auth.signOut();

    window.location.href = "../login.html";

}
