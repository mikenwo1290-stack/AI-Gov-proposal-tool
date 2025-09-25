"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROMPT_TEMPLATES = exports.isAnthropicEmbeddings = exports.isOpenAIEmbeddings = exports.isAnthropicProvider = exports.isOpenAIProvider = exports.isTest = exports.isDevelopment = exports.isProduction = exports.env = exports.generateId = exports.formatDate = exports.formatCurrency = void 0;
// Utils
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(amount);
};
exports.formatCurrency = formatCurrency;
const formatDate = (date) => {
    return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    }).format(date);
};
exports.formatDate = formatDate;
const generateId = () => {
    return Math.random().toString(36).substr(2, 9);
};
exports.generateId = generateId;
// Environment configuration
var env_1 = require("./env");
Object.defineProperty(exports, "env", { enumerable: true, get: function () { return env_1.env; } });
Object.defineProperty(exports, "isProduction", { enumerable: true, get: function () { return env_1.isProduction; } });
Object.defineProperty(exports, "isDevelopment", { enumerable: true, get: function () { return env_1.isDevelopment; } });
Object.defineProperty(exports, "isTest", { enumerable: true, get: function () { return env_1.isTest; } });
Object.defineProperty(exports, "isOpenAIProvider", { enumerable: true, get: function () { return env_1.isOpenAIProvider; } });
Object.defineProperty(exports, "isAnthropicProvider", { enumerable: true, get: function () { return env_1.isAnthropicProvider; } });
Object.defineProperty(exports, "isOpenAIEmbeddings", { enumerable: true, get: function () { return env_1.isOpenAIEmbeddings; } });
Object.defineProperty(exports, "isAnthropicEmbeddings", { enumerable: true, get: function () { return env_1.isAnthropicEmbeddings; } });
// Prompt Templates
exports.PROMPT_TEMPLATES = {
    EXECUTIVE_SUMMARY: `
Write a compelling executive summary for a government proposal with the following details:
- Problem: {problemStatement}
- Solution: {proposedSolution}
- Budget: {budget}
- Timeline: {timeline}

The executive summary should be:
- 2-3 paragraphs maximum
- Clear and concise
- Highlight the key benefits and impact
- Professional tone suitable for government officials
`,
    PROBLEM_STATEMENT: `
Develop a comprehensive problem statement for a government proposal based on:
- Current situation: {currentSituation}
- Challenges faced: {challenges}
- Impact on stakeholders: {impact}
- Data/evidence: {evidence}

The problem statement should:
- Clearly define the problem
- Quantify the impact where possible
- Reference relevant data or studies
- Be specific and actionable
`,
    SOLUTION_DESCRIPTION: `
Create a detailed solution description for a government proposal including:
- Proposed approach: {approach}
- Key components: {components}
- Implementation strategy: {strategy}
- Expected outcomes: {outcomes}

The solution should:
- Address all aspects of the problem
- Be realistic and achievable
- Include specific deliverables
- Demonstrate innovation where applicable
`,
    BUDGET_JUSTIFICATION: `
Provide detailed budget justification for the following items:
- Budget items: {budgetItems}
- Market rates: {marketRates}
- Previous similar projects: {similarProjects}

Each budget item should include:
- Detailed cost breakdown
- Market research supporting the cost
- Comparison with similar projects
- Clear justification for necessity
`,
    RISK_ASSESSMENT: `
Conduct a comprehensive risk assessment for a government proposal covering:
- Project scope: {scope}
- Timeline: {timeline}
- Resources: {resources}
- External factors: {externalFactors}

For each identified risk, provide:
- Risk description
- Likelihood (Low/Medium/High)
- Impact (Low/Medium/High)
- Mitigation strategies
- Contingency plans
`
};
