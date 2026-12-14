/* StudyHall topic catalog: economics depth (AP Micro / Macro and intro college units). Levels: 1 introductory, 2 standard, 3 intermediate, 4 advanced. See intake.js (addCatalog) for the format. */
(function (root) {
const I = root.StudyHallIntake || require('../intake.js');
I.addCatalog('econ', `
# ---- Microeconomics units ----
ecd_ppc|Production possibilities curve and comparative advantage|1|Basic concepts|ec_scarcity|production possibilities frontier;ppf;ppc;comparative advantage;absolute advantage;gains from trade;specialization;trade-offs;increasing opportunity cost
ecd_demandshift|Determinants of demand and supply shifts|2|Supply and demand|ec_demand ec_supply|shifts in demand;change in quantity demanded;substitutes and complements;normal and inferior goods;determinants of supply;movement along the curve
ecd_priceflr|Price ceilings, price floors and taxes|2|Supply and demand|ec_equil|price ceiling;price floor;minimum wage;rent control;tax incidence;excise tax;deadweight loss;black market
ecd_surplus|Consumer and producer surplus and efficiency|2|Supply and demand|ec_equil|consumer surplus;producer surplus;total surplus;allocative efficiency;economic efficiency;welfare economics
ecd_utility|Consumer choice, utility and the budget constraint|3|Consumer theory|ec_demand|marginal utility;diminishing marginal utility;utility maximization;budget constraint;indifference curves;consumer equilibrium
ecd_prodcost|Short-run production and cost curves|3|Firms and costs|ec_costs|marginal product;diminishing marginal returns;average total cost;average variable cost;marginal cost;fixed and variable costs;short-run cost curves
ecd_lrcost|Long-run costs and economies of scale|3|Firms and costs|ecd_prodcost|economies of scale;diseconomies of scale;long-run average cost;minimum efficient scale;constant returns to scale
ecd_perfcomp|Perfect competition|2|Market structures|ec_structures ecd_prodcost|perfectly competitive;price taker;profit maximization mr=mc;shutdown rule;long-run equilibrium;normal profit;economic profit
ecd_monopoly|Monopoly and price discrimination|3|Market structures|ec_structures ecd_prodcost|monopoly;natural monopoly;price discrimination;barriers to entry;monopoly deadweight loss;antitrust
ecd_oligopoly|Oligopoly, monopolistic competition and game theory|3|Market structures|ec_structures|oligopoly;monopolistic competition;game theory;prisoner's dilemma;nash equilibrium;collusion;cartel;payoff matrix;dominant strategy
ecd_factormkt|Factor markets: labor demand, wages and marginal revenue product|3|Factor markets|ec_factor ecd_prodcost|marginal revenue product;derived demand;monopsony;wage determination;labor supply;resource markets;hiring decision
ecd_publicgood|Public goods, externalities and government intervention|2|Market failure|ec_externality|public goods;free rider;negative externality;positive externality;pigouvian tax;subsidy;tragedy of the commons;coase theorem;common resources
ecd_inequality|Income distribution, inequality and taxes|2|Market failure|ec_factor|lorenz curve;gini coefficient;progressive tax;regressive tax;proportional tax;income inequality;poverty line;transfer payments
# ---- Macroeconomics units ----
ecd_gdpcalc|Calculating GDP: nominal, real and the deflator|2|Measuring the economy|ec_gdp|nominal gdp;real gdp;gdp deflator;gdp per capita;expenditure approach;c + i + g + nx;net exports;gnp;base year
ecd_unemp|Unemployment and its types|2|Measuring the economy|ec_cycle|unemployment rate;frictional unemployment;structural unemployment;cyclical unemployment;natural rate of unemployment;labor force participation;discouraged workers
ecd_infl|Inflation, CPI and price indexes|2|Measuring the economy|ec_cycle|consumer price index;cpi;inflation rate;deflation;disinflation;hyperinflation;cost-push inflation;demand-pull inflation;real vs nominal values;cost of living adjustment
ecd_circular|Circular flow, saving and investment|1|Measuring the economy|ec_systems|circular flow;saving and investment;loanable funds;crowding out;capital formation;leakages and injections
ecd_aggdemand|Aggregate demand and the multiplier|3|AD-AS model|ec_adas|multiplier effect;spending multiplier;marginal propensity to consume;marginal propensity to save;tax multiplier;shifts in aggregate demand;wealth effect
ecd_srlr|Short-run and long-run aggregate supply and equilibrium|3|AD-AS model|ec_adas|sras;lras;full employment output;recessionary gap;inflationary gap;supply shock;stagflation;self-correction
ecd_phillips|The Phillips curve and the inflation-unemployment tradeoff|3|AD-AS model|ecd_srlr ecd_unemp ecd_infl|phillips curve;short-run phillips curve;long-run phillips curve;stagflation;natural rate;expectations
ecd_moneymkt|Money market, interest rates and the loanable funds model|3|Money and banking|ec_money|money demand;money supply;nominal interest rate;real interest rate;fisher equation;loanable funds market;time value of money;liquidity preference
ecd_banking|Banking: fractional reserve and the money multiplier|2|Money and banking|ec_money|reserve requirement;fractional reserve banking;money multiplier;excess reserves;bank balance sheet;m1 and m2;fdic;deposit expansion
ecd_fedtools|Federal Reserve tools: open market operations, discount rate, interest on reserves|3|Money and banking|ec_monetary ecd_banking|open market operations;discount rate;federal funds rate;interest on reserves;quantitative easing;expansionary monetary policy;contractionary monetary policy
ecd_deficit|Budget deficits, national debt and fiscal policy tradeoffs|2|Fiscal policy|ec_fiscal|budget deficit;national debt;budget surplus;automatic stabilizers;discretionary fiscal policy;crowding out;debt-to-gdp
ecd_exchange|Exchange rates, balance of payments and net capital outflow|3|International economics|ec_trade|exchange rate;appreciation;depreciation;balance of payments;current account;capital account;trade deficit;foreign exchange market;purchasing power parity
ecd_tradepol|Trade policy: tariffs, quotas and trade agreements|2|International economics|ec_trade ecd_ppc|tariff;import quota;protectionism;free trade;wto;nafta;usmca;trade barriers;dumping;infant industry
ecd_growth2|Sources of economic growth and productivity|2|Long-run growth|ec_growth|productivity;human capital;physical capital;technological progress;solow model;rule of 70;convergence;endogenous growth;capital deepening
ecd_dev|Development economics: poverty, institutions and aid|3|Long-run growth|ec_growth|developing countries;poverty trap;foreign aid;microfinance;human development index;institutions and growth;demographic transition;remittances
ecd_behav|Behavioral economics and decision-making|3|Applied economics|ec_scarcity|behavioral economics;nudge;loss aversion;sunk cost fallacy;framing;bounded rationality;endowment effect;mental accounting;present bias
ecd_laborecon|Labor economics: unions, discrimination and minimum wage|3|Applied economics|ec_factor|labor unions;collective bargaining;wage discrimination;human capital theory;efficiency wage;monopsony and minimum wage;gig economy
ecd_pubfin|Public finance: taxation, public choice and government spending|3|Applied economics|ec_fiscal|public choice theory;rent seeking;tax incidence;laffer curve;ability to pay;benefit principle;entitlements;social security;medicare
ecd_econometric|Economic data, graphs and economic reasoning|1|Basic concepts|ec_scarcity|economic models;ceteris paribus;positive and normative economics;marginal analysis;incentives;reading economic graphs;correlation vs causation
`);
})(typeof window !== 'undefined' ? window : globalThis);
