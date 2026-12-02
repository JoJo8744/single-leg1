// S     = spot price of the underlying (dollars per share)
// K     = strike price (dollars per share)
// T     = time to expiry in years (days / 365)
// r     = risk-free interest rate as a decimal (4% = 0.04)
// sigma = implied volatility as a decimal (55.5% = 0.555)
// type  = "call" or "put"
//
// N(x)  = normCdf(x): area under the bell curve left of x (probability 0 to 1)
// φ(x)  = normPdf(x): height of the bell curve at x
// d1    = N(d1) is the call delta
// d2    = N(d2) is roughly the probability of finishing ITM
// K * e^(-rT) = strike discounted back to today

export function normPdf(x: number): number {
  return Math.exp(-(x ** 2) / 2) / Math.sqrt(2 * Math.PI);
}

export function normCdf(x: number): number {
  if (x < 0) return 1 - normCdf(-x);
  const t = 1 / (1 + 0.2316419 * x);
  const poly =
    t * (0.319381530 +
    t * (-0.356563782 +
    t * (1.781477937 +
    t * (-1.821255978 +
    t * 1.330274429))));
  return 1 - normPdf(x) * poly;
}

export function d1(S: number, K: number, T: number, r: number, sigma: number): number {
   return (Math.log(S/K) + (r + (sigma ** 2) / 2) * T) / (sigma * Math.sqrt(T));
   
}

export function d2(S: number, K: number, T: number, r: number, sigma: number) : number{
    const d1Value = d1(S, K, T, r, sigma);
    return d1Value - sigma * Math.sqrt(T);  

}
/*d1Value!!! ne tipo a al whatever*/

/*
export function callPrice(S: number, K: number, T: number, r: number, sigma: number){
    const d1Value = d1(S, K, T, r, sigma);
    const d2Value = d2(S, K, T, r, sigma);
    return S * normCdf(d1Value) - K * Math.exp(-r * T) * normCdf(d2Value);

}

export function putPrice(S: number, K: number, T: number, r: number, sigma: number){
    const d1Value = d1(S, K, T, r, sigma);
    const d2Value = d2(S, K, T, r, sigma);
    return K * Math.exp(-r * T) * normCdf(-d2Value) - S * normCdf(-d1Value);
    
}
*/

export function optionPrice(S: number, K: number, T: number, r: number, sigma: number, type: "call" | "put") : number {
    const d1Value = d1(S, K, T, r, sigma);
    const d2Value = d2(S, K, T, r, sigma);

    if (type === "call"){
        return  S * normCdf(d1Value) - K * Math.exp(-r * T) * normCdf(d2Value)
    }   else {
            return K * Math.exp(-r * T) * normCdf(-d2Value) - S * normCdf(-d1Value)
    }
}

export function delta(S: number, K: number, T: number, r: number, sigma: number, type: "call" | "put") : number {
    const d1Value = d1(S, K, T, r, sigma);

    if(type === "call"){
        return normCdf(d1Value);
    } else {
        return normCdf(d1Value) - 1;
    }
}

export function gamma(S: number, K: number, T: number, r: number, sigma: number) : number {
    const d1Value = d1(S, K, T, r, sigma);

    return normPdf(d1Value) / (S * sigma * Math.sqrt(T));
}

export function vega (S: number, K: number, T: number, r: number, sigma: number) : number {
    const d1Value = d1(S, K, T, r, sigma);

    return S * normPdf(d1Value) * Math.sqrt(T) / 100;

}

export function theta (S: number, K: number, T: number, r: number, sigma: number, type: "call" | "put") : number {
    const d1Value = d1(S, K, T, r, sigma);
    const d2Value = d2(S, K, T, r, sigma);

    if (type === "call"){
        return (-S * normPdf(d1Value) * sigma / (2 * Math.sqrt(T)) - r * K * Math.exp(-r * T) * normCdf(d2Value)) / 365;
    } else {
        return (-S * normPdf(d1Value) * sigma / (2 * Math.sqrt(T)) + r * K * Math.exp(-r * T) * normCdf(-d2Value)) / 365;
    }
}

export function rho (S: number, K: number, T: number, r: number, sigma: number, type: "call" | "put") : number {
    const d2Value = d2(S, K, T, r, sigma);

    if (type === "call") {
        return K * T * Math.exp(-r * T) * normCdf(d2Value) / 100;
    } else {
        return -K * T * Math.exp(-r * T) * normCdf(-d2Value) / 100;

    }
}
