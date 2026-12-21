import "../shared/global.css";
import "./auth.css";
import ticketyLogo from "../../../shared/imgs/Tickety logo.png";

export function Navbar(){
    return(
    <header className="navbar">
        <div className="brand">
            <img className="brand-icon" src={ticketyLogo} alt="" />
            <h2>Tickety</h2>
        </div>
    </header>
    );
}

export function Footer(){
    return(
        <footer className="footer">
            <p>&copy; 2026</p>
        </footer>
    )
}
