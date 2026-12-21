import {Navbar, Footer} from "./common_components"
import {Link, useNavigate} from "react-router";
import {useState} from "react";
import { validateUser } from "../../api";

function Login_body(){
    const navigate = useNavigate()
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handle_submission = async (e) => {
        e.preventDefault();
        setError("");
        setIsSubmitting(true);
        try {
            const form = e.currentTarget
            const formData = new FormData(form);
            const data = Object.fromEntries(formData);

            const response = await validateUser(data);

            if (!response.ok) {
                let message = "Login failed.";
                const responseText = await response.text();

                try {
                    const body = JSON.parse(responseText);
                    message = body.error || body.err || message;
                } catch {
                    message = responseText;
                }

                setError(message || "Login failed.");
                return;
            }

            const { token, role } = await response.json();

            if (role !== "Organizer") {
                setError("This account is not an organizer.");
                return;
            }

            localStorage.setItem("token", token);
            form.reset();
            navigate('/home');
        } catch {
            setError("Cannot connect to the server.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return(<main className = "auth-panel">
        <h1 className="title">Welcome</h1>
        <form className = "auth-form" onSubmit={handle_submission}>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <div className = "auth-inputs">
                <label className = "auth-email-input-label">
                    <h3>Email Address</h3>
                    <input type="email" 
                    name="email" 
                    autoComplete="email" required />
                </label>
                <label className = "auth-input-label">
                    <h3>Password</h3>
                    <input 
                    type = "password" 
                    name = "password" 
                    minLength={8}
                    pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$" 
                    autoComplete="current-password"
                    required /> 
                </label>
            </div>
            <button type="submit" disabled={isSubmitting}>
                <b>{isSubmitting ? "Logging in..." : "Login"}</b>
            </button>
        </form>
        <Link to="/">Don't have an account? Sign up!</Link>
    </main>);
}

export function handle_logout() {
    localStorage.removeItem("token");
}

export default function Login(){
    return (<>
                <div className = "page-wrapper">
                    <Navbar/>
                    <div className="band1"></div>
                    <div className="band2"></div>
                    <Login_body/>
                </div>
                {/* <Footer/> */}
            </>);
}