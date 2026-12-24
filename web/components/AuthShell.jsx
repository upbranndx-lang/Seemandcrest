import Nav from './Nav';
import Footer from './Footer';
import '../app/account.css';

export default function AuthShell({ title, lead, photo, caption, children }) {
  return (
    <>
      <Nav />
      <main id="top" className="wrap auth">
        <div className="auth-box">
          <div className="auth-photo" style={{ backgroundImage: `url(${photo})` }}>
            <p>{caption}</p>
          </div>
          <div className="auth-main">
            <h1>{title}</h1>
            <p className="auth-lead">{lead}</p>
            {children}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
