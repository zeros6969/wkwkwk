import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[1280px] px-5 py-32 md:px-10">
      <p className="label">404 · Terra incognita</p>
      <h1 className="display mt-4 text-5xl font-light">This part of the map is blank.</h1>
      <Link href="/" className="btn btn-ghost mt-8">
        Back to port
      </Link>
    </div>
  );
}
