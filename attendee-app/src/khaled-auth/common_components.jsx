import "../shared/global.css";
import "./auth.css";

export function Navbar(){
    return(
    <header className="navbar">
        <div className="brand">
            <span className="brand-icon">🎟️</span>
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
