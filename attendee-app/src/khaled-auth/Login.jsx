import {Navbar, Footer} from "./common_components"
import {Link, useNavigate} from "react-router";
import { validateUser } from "../../api";

function Login_body(){
    const navigate = useNavigate()

    const handle_submission = async (e) => {
        e.preventDefault();
        const form = e.currentTarget
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);

        const response = await validateUser(data);

        if(response.ok){
            form.reset();
            navigate('/attendee-homepage')
        }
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
            <button type = "submit"><b>Login</b></button>
        </form>
        <Link to="/">Don't have an account? Sign up!</Link>
    </main>);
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