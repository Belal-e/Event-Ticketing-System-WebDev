import {Navbar, Footer} from "./common_components"
import {Link, useNavigate} from "react-router";

function Signup_body(){
    const navigate = useNavigate()

    const handle_submission = async (e) => {
        e.preventDefault();
        const form = e.currentTarget
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);

        form.reset();
        navigate('/login')

        //Awaiting Backend
        // const response = await fetch('/attendee', {
        //     method: 'POST',
        //     headers: { 'Content-Type': 'application/json' },
        //     body: JSON.stringify(data),
        // });

        // if (response = "ok"){
        //     form.reset();
        // }
    }

    return(<main className = "auth-panel">
        <h1 className="title">Welcome</h1>
        <form className = "auth-form" onSubmit={handle_submission}>
            <div className = "auth-inputs">
                <label className = "auth-input-label">
                    <h3>Username</h3>
                    <input type = "text" name = "username" required /> 
                </label>
                <label className = "auth-input-label">
                    <h3>Password</h3>
                    <input type = "password" name = "password" required /> 
                </label>
            </div>
            <label className = "auth-email-input-label">
                    <h3>Email Address</h3>
                    <input type = "email" name = "email" required /> 
                </label>
            <button type = "submit"><b>Sign up</b></button>
        </form>
        <Link to="/login">Already have an account? Login!</Link>
    </main>);
}


export default function Signup(){
    return (<div className = "page-wrapper">
                    <div className = "page-wrapper">
                        <Navbar/>
                        <div className="band1"></div>
                        <div className="band2"></div>
                        <Signup_body/>
                    </div>
                    <Footer/>
                </div>);
}