import {optionPrice, normCdf, delta, gamma, vega, theta, rho} from "@/lib/blackScholes"

export default function Home() {
    return(
        <main className="p-8">
            <p>Textbook call: {optionPrice(100, 100, 1, 0.05, 0.2, "call")}</p>
            <p>Textbook put: {optionPrice(100, 100, 1, 0.05, 0.2, "put")}</p>  
            <p>Nvda put1: {optionPrice(156.05, 145, 30 / 365, 0.04, 0.5669, "put")}</p>
            <p>N(0): {normCdf(0)}</p>          
            <p>N(1): {normCdf(1)}</p>
            <p>Delta test put: {delta(100, 100, 1, 0.05, 0.2, "put")}</p>
            <p>Delta test call: {delta(100, 100, 1, 0.05, 0.2, "call")}</p>
            <p>Gamma test: {gamma(100, 100, 1, 0.05, 0.2)}</p>
            <p>Vega test: {vega(100, 100, 1, 0.05, 0.2)}</p>
            <p>Theta test call: {theta(100, 100, 1, 0.05, 0.2, "call")}</p>
            <p>Theta test put: {theta(100, 100, 1, 0.05, 0.2, "put")}</p>
            <p>Rho test call: {rho(100, 100, 1, 0.05, 0.2, "call")}</p>
            <p>Rho test put: {rho(100, 100, 1, 0.05, 0.2, "put")}</p>
        
        </main>
    )
}

