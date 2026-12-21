import {Navbar, Footer} from "./common_components"
import {Link, useNavigate} from "react-router";
import {useState} from "react";
import { createNewUser } from "../../api";

function Signup_body(){
    const navigate = useNavigate()
    const [profileImagePreview, setProfileImagePreview] = useState("")
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const resetProfileImage = (event) => {
        event.preventDefault();
        setProfileImagePreview("");
        const input = event.currentTarget
            .closest(".profile-avatar-wrapper")
            ?.querySelector('input[name="profileImage"]');
        if (input) input.value = "";
    }

    const handle_submission = async (e) => {
        e.preventDefault();
        setError("");
        setIsSubmitting(true);

        try {
            const form = e.currentTarget
            const formData = new FormData(form);
            const data = Object.fromEntries(formData);
            data.role = "Attendee";

            if (formData.get("profileImage")?.size) {
                data.profileImage = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(formData.get("profileImage"));
                });
            } else {
                data.profileImage = "";
            }

            const response = await createNewUser(data);

            if (!response.ok){
                let message = "Signup failed.";
                const responseText = await response.text();

                try {
                    const body = JSON.parse(responseText);
                    message = body.error || body.err || message;
                } catch {
                    message = responseText;
                }

                setError(message || "Signup failed.");
                return;
            }

            form.reset();
            setProfileImagePreview("");
            navigate('/login');
        } catch {
            setError("Cannot connect to the server.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return(<main className = "auth-panel">
        <h1 className="title">Welcome</h1>
        <form className = "auth-form signup-form" onSubmit={handle_submission}>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <div className="profile-avatar-wrapper">
                <label className="profile-avatar-upload" title="Upload profile image">
                    {profileImagePreview
                        ? <img src={profileImagePreview} alt="Profile preview" />
                        : <span className="profile-avatar-symbol" aria-hidden="true">+</span>}
                    <input
                        type="file"
                        name="profileImage"
                        accept="image/png, image/jpeg, image/jpg"
                        onChange={(event) => {
                            const file = event.target.files?.[0];
                            setProfileImagePreview(file ? URL.createObjectURL(file) : "");
                        }}
                    />
                </label>
                {profileImagePreview && (
                    <button
                        type="button"
                        className="profile-avatar-reset"
                        onClick={resetProfileImage}
                        aria-label="Reset profile picture"
                        title="Reset profile picture"
                    >
                        <span aria-hidden="true">x</span>
                    </button>
                )}
            </div>
                        <div className = "auth-inputs signup-inputs">
                <label className = "auth-input-label">
                    <h3>First Name</h3>
                    <input 
                    type="text" 
                    name="firstName" 
                    autoComplete="given-name" 
                    required />
                </label>
                <label className = "auth-input-label">
                    <h3>Last Name</h3>
                    <input 
                    type="text" 
                    name="lastName" 
                    autoComplete="family-name" 
                    required />
                </label>
                <label className = "auth-email-input-label">
                    <h3>Email Address</h3>
                    <input 
                    type="email" 
                    name="email" 
                    autoComplete="email" 
                    required />
                </label>
                <label className = "auth-input-label">
                    <h3>Phone</h3>
                    <input 
                    type="tel" 
                    name="phone" 
                    minLength={10}
                    maxLength={15}
                    autoComplete="tel" 
                    pattern="[0-9]{10,15}" 
                    title="Phone number must be at least 10 numbers long and at most 15."
                    required />
                </label>
            </div>
            <label id= "passwordinput" className = "auth-input-label">
                    <h3>Password</h3>
                    <input 
                    type="password" 
                    name="password" 
                    autoComplete="new-password" 
                    minLength={8}
                    pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$"
                    title="Use at least 8 characters, including uppercase, lowercase, and a number" 
                    required />
                </label>
            <button type="submit" disabled={isSubmitting}>
                <b>{isSubmitting ? "Signing up..." : "Sign up"}</b>
            </button>
        </form>
        <Link to="/login">Already have an account? Login!</Link>
    </main>);
}


export default function Signup(){
    return (<>
                <div className = "page-wrapper">
                    <Navbar/>
                    <div className="band1"></div>
                    <div className="band2"></div>
                    <Signup_body/>
                </div>
            </>);
}