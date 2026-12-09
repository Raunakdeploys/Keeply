import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || "Something unexpected happened.",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#f5f5f7] p-6 text-[#1d1d1f]">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-[0_8px_32px_rgba(0,0,0,0.06)]">
            <p className="text-xs font-semibold text-[#dc2626]">Keeply</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">Something went wrong</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#6e6e73]">
              We couldn’t finish rendering this screen safely. Reload to resume your session.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-[#1d1d1f] px-5 text-sm font-medium text-white cursor-pointer"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
