const paths = {
  account: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  cart: 'M5 8h14l1 13H4L5 8ZM9 10V6a3 3 0 0 1 6 0v4',
  delivery: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  down: 'm6 9 6 6 6-6',
  exit: 'M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5',
  orders: 'm12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5V13',
  security: 'M12 2 4 5v6c0 5 3.5 9 8 11 4.5-2 8-6 8-11V5l-8-3ZM9 12l2 2 4-5',
};

export default function ProfileIcon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
