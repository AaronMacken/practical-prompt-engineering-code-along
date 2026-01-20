# Prompts

## Zero Shot

### What it is

Ask the model to do something without giving examples. You're relying on what it already "knows" from training.

### When to use

Best for simple/common tasks the model has likely seen a lot of, for example:

- Generating small code scaffolds
- Proofreading
- Summarizing, etc.

### Prompt Example

```
Create a prompt library application in HTML, CSS, and JavaScript.

Create an HTML page with a form containing fields for the prompt title and content

Add a save prompt button that saves to localStorage

Display saved prompts in cards
```

---

## One Shot

### What it is

Provide one example that demonstrates the pattern you want, then ask the model to produce a similar output for a new input.

### When to use

Best when one representative example clearly shows the desired:

- Format
- Style
- Approach

### Notes (best practices)

- Choose the example carefully — it sets the pattern
- Use a typical example (not an edge case)
- Include all elements you want in the output
- Pair the example with explicit instructions
- Don't overcomplicate the example — the model will generalize

### Prompt Example (Web Dev / Feature Planning)

```
You are helping develop a prompt library application. Here's an example of how to analyze and implement a new feature:

EXAMPLE: Feature Request: "Add a favorites/bookmarking system"

Implementation Plan:

User Story:
As a user, I want to mark prompts as favorites so I can quickly access my most-used prompts without scrolling through the entire library.

Technical Requirements:
- Add a heart/bookmark icon to each prompt card
- Store favorite status in localStorage or database
- Create a filter to show only favorited prompts
- Visual indicator when a prompt is favorited (filled vs outlined icon)

Code Structure:

// Data model update
prompt = {
  id: 'prompt-123',
  title: 'Marketing Email Generator',
  content: '...',
  isFavorite: false,
  createdAt: '2024-01-15',
  rating: 4.5
}

// Toggle favorite function
function toggleFavorite(promptId) {
  const prompt = prompts.find(p => p.id === promptId);
  prompt.isFavorite = !prompt.isFavorite;
  saveToStorage(prompts);
  updateUI();
}

UI/UX Considerations:
- Place favorite icon in consistent location (top-right of card)
- Use intuitive icons (heart or star)
- Provide visual feedback on click
- Add "Favorites" filter tab in navigation

YOUR TASK:
Analyze the following feature request using the EXACT same format as above.

Feature Request:
"Add a 5-star rating component to rate prompt effectiveness"
```

---

## Few Shot

### What it is

Provide 2 or more examples that demonstrate the pattern you want, then ask the model to apply that pattern to a new input.

### When to use

Best when:

- You need consistency across varied inputs
- The pattern has multiple valid variations
- The task is domain-specific
- You're doing classification or standardization

### Notes (best practices)

- Diversity matters (cover different input types)
- Include at least one edge or failure case if relevant
- Keep examples concise but complete
- Test with different numbers of examples

### Prompt Example (Web Dev / Feature Prompt Generation)

```
I need you to create a prompt for implementing a new feature. Here are examples of effective feature implementation prompts:

EXAMPLE 1: Save/Delete Functionality Prompt
Create a save and delete system for a prompt library application with the following requirements:

Technical Specifications:
- Save button that persists prompts to localStorage
- Delete button with confirmation dialog
- Visual feedback on successful save
- Trash icon with hover effect
- Auto-save indicator

Provide complete HTML, CSS, and JavaScript with:
- Semantic HTML with data attributes
- CSS animations
- JavaScript with event delegation
- localStorage integration

EXAMPLE 2: Star Rating Component Prompt
Build a 5-star rating system with:
- Interactive stars
- Half-star precision
- Average rating display
- Immediate updates

Data model:
{
  promptId: 'prompt-001',
  ratings: [5, 4, 5, 3, 5],
  userRating: 4,
  averageRating: 4.4
}

YOUR TASK:
Create a detailed prompt for building a "notes section" feature where users can add, edit, save, and delete notes for each prompt.

Follow the same structure as the examples.
Keep it minimal and production-ready.
```

---

## Structured Output

### What it is

Getting consistent and usable formats from AI responses the first time, eliminating the need for manual reformatting.

### Why this matters

- Saves hours of copy/pasting and reformatting output
- **Critical for production code** where you need predictable, parseable responses
- Prevents breaking applications with inconsistent response formats (paragraphs vs JSON vs bullet points)
- Essential when passing AI-generated content to other parts of your application

### When to use

- Any time you need a **specific format**
- Generating multiple similar items (functions, tests, docs, data, etc.)
- Extracting structured data from unstructured sources (user feedback, emails, logs)
- When you're tired of reformatting responses

### Basic Example

```
Extract the meeting details from this email.

Format like this:
Date: [date]
Time: [time]
Location: [location]
Topic: [topic]

Email: "Let's meet tomorrow at 2 PM in Conference Room B to discuss the Q4 budget."
```

### JSON Output Example (for applications)

```
Convert this error into JSON. Return ONLY the JSON, no explanation.

"Error 404 occurred at 3:45 PM when trying to access /users/profile endpoint"
```

### Advanced Example (Metadata Tracking System)

```
Create a metadata tracking system for a prompt journal web application that is attached to our prompts in our prompt library.

FUNCTION SPECIFICATIONS:
1. trackModel(modelName: string, content: string): MetadataObject
   - Accept any non-empty string for modelName
   - Auto-generate createdAt timestamp
   - Estimate tokens from content

2. updateTimestamps(metadata: MetadataObject): MetadataObject
   - Update the updatedAt field
   - Validate updatedAt >= createdAt

3. estimateTokens(text: string, isCode: boolean): TokenEstimate
   - Base calculation: min = 0.75 * word_count, max = 0.25 * character_count
   - If isCode=true, multiply both by 1.3
   - Confidence: 'high' if <1000 tokens, 'medium' if 1000-5000, 'low' if >5000

VALIDATION RULES:
- All dates must be valid ISO 8601 strings (YYYY-MM-DDTHH:mm:ss.sssZ)
- Model name must be non-empty string, max 100 characters
- Throw errors for invalid inputs with descriptive messages

OUTPUT SCHEMA:
{
  model: string,
  createdAt: string (ISO 8601),
  updatedAt: string (ISO 8601),
  tokenEstimate: {
    min: number,
    max: number,
    confidence: 'high' | 'medium' | 'low'
  }
}

VISUAL DISPLAY:
Create an HTML/CSS component that adds and displays metadata in the prompt card:
- Model name
- Timestamps in human-readable format
- Token estimate with color-coded confidence (green/yellow/red)
- Sort by createdAt descending

CONSTRAINTS:
- Pure JavaScript only (no external libraries)
- Must work in browser environment
- Include try/catch error handling
```

### Best Practices

- Specify the exact format you need upfront
- Use "Return ONLY [format]" to prevent extra explanations
- Define schemas/templates clearly
- Include validation rules when relevant
- Consider edge cases in your specifications

---

## Context Placement

### What it is

How the position of information inside a long prompt or chat affects how well the model uses it.

### Key finding

Models perform best when critical information is placed:

- **At the beginning of the context** (best)
- **At the end of the context**

Information placed in the middle of long contexts is often ignored.

### Why this matters

Even with large context windows, models don't reliably use all provided information.

In long inputs:

- Middle content may be partially or completely lost
- Performance can be worse than providing no context at all

### When this shows up

- Long chats
- Multi-document prompts
- Large system prompts or instructions
- AI-powered apps with accumulating conversation history

### Best practices

- Put the most important context first
- Put secondary but still important context last
- Leave less critical details in the middle
- Keep prompts and conversations as short as possible
- Start a new chat when context grows large or direction changes

### Practical takeaway for web dev teams

- **Front-load:** requirements, constraints, expected output format
- **Append:** late-breaking clarifications, changes, or overrides
- **Avoid** burying critical instructions in long descriptions or chat history

---

## Chain of Thought (CoT)

### What it is

Adding "let's think step by step" (or similar reasoning prompts) to guide the model through multi-step reasoning processes.

### Key finding

Research from "Large Language Models are Zero-Shot Reasoners" showed dramatic accuracy improvements:

- Multi-arithmetic problems: **17.7% → 78.7% accuracy**
- Performance scales with model size
- Works without few-shot examples (zero-shot)

### Why this matters

- A simple **five-word addition** can dramatically improve output quality
- Versatile and task-agnostic (works for code, math, complex reasoning, etc.)
- Forces the model to break down complex problems into manageable steps
- Reasoning performance improves with larger models

### When to use

- Complex problems requiring multiple steps
- Tasks where intermediate reasoning helps (math, logic, debugging)
- Code generation for intricate features
- Any time you want the model to "show its work"

### Notes (best practices)

- Use phrases like "think step by step" or "let's work through this step by step"
- Can be combined with structured output for even better results
- Breaking down the steps yourself (as shown in advanced example) gives more control
- Works across different types of tasks without modification

### Prompt Example (Basic)

```
Can penguins fly?
Think through this step by step.
```

### Prompt Example (Advanced - Import/Export System)

```
Let's build a complete export/import system step by step.

Step 1: First, analyze what data we need to export:
- All prompts with their metadata

Step 2: Design the export JSON schema that includes:
- Version number for future compatibility
- Export timestamp
- Statistics (total prompts, average rating, most used model)
- Complete prompts array

Step 3: Create the export function that:
- Gathers all data from localStorage
- Validates data integrity
- Creates a blob and triggers download with timestamp

Step 4: Create the import function that:
- Reads the uploaded file
- Validates the JSON structure and version
- Checks for duplicate IDs
- Merges or replaces existing data based on user choice

Step 5: Add error recovery:
- Backup existing data before import
- Rollback on failure
- Provide detailed error messages

Add the import and export buttons and merge conflict resolution prompts

Implement this complete system with all steps. Think step by step.
```

---

## Delimiters/XML

### What it is

Using visual boundaries (like `---`, `###`, or XML tags like `<section>`) to separate and organize different parts of your prompt.

### Why this matters

- LLMs process information better when it's clearly sectioned
- Similar to how humans use visual hierarchy (headlines, subheadings, body text) to understand importance
- Makes complex prompts easier for the model to parse and follow
- Improves accuracy by reducing ambiguity about what belongs where

### When to use

- Any time you have a **complex prompt**
- When working with multiple data sources or sections
- Organizing multi-part instructions
- Structuring research requests or analysis tasks
- You'll likely use these often in production work

### Notes (best practices)

- **Any delimiter works** - choose what's clear and be consistent
- You can even make up your own delimiters
- XML tags are particularly effective for nested or hierarchical information
- Common choices: `---`, `###`, `<tags>`, triple backticks, `===`
- Consistency matters more than which specific delimiter you choose

### Prompt Example (Research Planning with XML)

```
I need to research how existing tools handle prompt management and version control to inform architecture decisions for a prompt library I'm building and hoping to move to production. Please research and analyze different approaches using this structure:

<research_area>
<topic>Prompt Management Solutions</topic>
<questions>
- What tools currently exist for prompt library management?
</questions>
</research_area>

<research_area>
<topic>Collaboration Features</topic>
<questions>
- How do teams share Postman collections or Insomnia workspaces?
- What permission models exist in developer tools?
</questions>
</research_area>

<research_area>
<topic>Technical Implementation Details</topic>
<questions>
- What databases do similar tools use (research from their engineering blogs)?
- How do they handle search at scale?
- What's their approach to data export/import?
- How do they prevent abuse and implement rate limiting?
</questions>
</research_area>

For each research area:
1. Find concrete examples from real products
2. Identify patterns across successful tools
3. Highlight common failures or user complaints
4. Estimate implementation complexity

Then synthesize this into:
- A competitive analysis matrix
- Recommended features for our MVP vs future releases
- Technical decisions informed by market research
```

---

## Personas

### What it is

Assigning a role or identity to the model (e.g., "You are a senior engineer") to access relevant training data and set appropriate tone/style.

### Why this matters

- **Not about making the model "smarter"** - it's about pattern matching to relevant training data
- Example: "You are a database expert" → model accesses training data related to indexes, normalization, query optimization
- Different personas yield different perspectives on the same problem
- Affects vocabulary, structure, error-checking, and confidence level

### When to use

- When you need domain-specific expertise or terminology
- To set the right tone/style (friendly vs. no-nonsense)
- To get different perspectives (UX designer vs. security engineer)
- For learning/tutoring scenarios
- Code reviews, documentation, debugging, architecture decisions

### Notes (best practices)

- Keep personas concise - long personas make responses more rigid
- You can **change personas mid-conversation** to get different viewpoints
- Personas primarily affect: vocabulary selection, response structure, error-checking behavior, confidence in assertions
- Match the persona to your actual need (don't add complexity for no reason)

### Common Use Cases

```
Code review: "You are a senior engineer focused on security and performance"

Documentation: "You are a technical writer who prioritizes clarity for beginners"

Debugging: "You are a systematic debugger who checks assumptions"

Architecture: "You are a solutions architect who considers scalability"
```

### Prompt Example (Technical Specification)

```
You are a Senior Engineer with experience building startups from zero to MVP.

Our prompt library currently runs entirely in the browser with localStorage. We're considering making it a production-ready tool that teams can use. Create a comprehensive technical specification that includes:

1. **System Architecture Document** that covers:
   - Data persistence strategy (evaluate PostgreSQL vs DynamoDB vs Firebase)
   - Authentication approach (OAuth, magic links, or API keys)
   - Real-time collaboration requirements
   - Rate limiting and abuse prevention
   - Search infrastructure (full-text search vs vector embeddings)

2. **API Design Specification** with:
   - RESTful endpoints vs GraphQL evaluation
   - Versioning strategy
   - Pagination approach for large prompt libraries
   - Webhook events for integrations

3. **Scaling Projections**:
   - Start with 100 users → path to 1M users
   - Cost per user at different tiers
   - Performance benchmarks to maintain

Use your experience to make opinionated recommendations. Write as if you're presenting to a junior engineering team.
```
