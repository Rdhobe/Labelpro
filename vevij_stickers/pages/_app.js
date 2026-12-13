import "../styles/globals.css";
import Head from "next/head";
import { useEffect, useState } from "react";
import Router from "next/router";

export default function App({ Component, pageProps }) {
  const [isRouteLoading, setIsRouteLoading] = useState(false);
  useEffect(() => {
    const start = () => setIsRouteLoading(true);
    const done = () => setIsRouteLoading(false);
    Router.events.on("routeChangeStart", start);
    Router.events.on("routeChangeComplete", done);
    Router.events.on("routeChangeError", done);
    return () => {
      Router.events.off("routeChangeStart", start);
      Router.events.off("routeChangeComplete", done);
      Router.events.off("routeChangeError", done);
    };
  }, []);
  return (
    <>
      <Head>
        <title>Vevij Stickers - Excel to Sticker Generator</title>
        <meta name="description" content="Upload Excel, customize sticker templates with drag-and-drop, and print thermal stickers." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" type="image/png" href="/logo.png" />
      </Head>
      <div className="app-bg"><div className="page-transition"><Component {...pageProps} /></div></div>
      {isRouteLoading && (
        <div className="global-loader" role="status" aria-live="polite">
          <div className="global-loader__inner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Loading" className="global-loader__logo" />
            <div className="global-loader__ring"></div>
          </div>
        </div>
      )}
    </>
  );
}
