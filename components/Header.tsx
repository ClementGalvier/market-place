import Link from "next/link";

export default function Header({ email }: { email?: string }) {
  return (
    <header className="header">
      <div className="header-inner">
        <Link href="/" className="brand">
          <span className="brand-mark">S</span>
          <span>Staff Market</span>
        </Link>
        <div className="header-right">
          {email && <span className="header-email">{email}</span>}
          <Link href="/add" className="btn btn-sell">
            Sell
          </Link>
        </div>
      </div>
    </header>
  );
}
