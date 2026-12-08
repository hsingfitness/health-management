(() => {
"use strict";
const questions = [
{topic:"Food Preservation & Safety Control",q:"What is the safest habit before helping prepare food?",a:["Wash hands with soap and water","Touch your face","Use the same unwashed cloth for everything"],correct:0,why:"Washing hands with soap and water helps remove germs before food is handled."},
{topic:"Food Preservation & Safety Control",q:"Why should raw meat be kept separate from ready-to-eat foods?",a:["To make the fridge look tidy","To reduce cross-contamination—the transfer of germs","Because raw meat must never be cooked"],correct:1,why:"Keeping raw meat separate helps stop germs transferring to foods that may not be cooked again."},
{topic:"Food Preservation & Safety Control",q:"A food packet has storage instructions. What should your family do?",a:["Ignore them if the food looks normal","Taste the food to check it","Follow the label and suitable food-safety guidance"],correct:2,why:"Storage instructions are specific to the product. Looking or tasting cannot reliably show whether food is safe."},
{topic:"Food Preservation & Safety Control",q:"Which action helps reduce the chance of germs spreading in a kitchen?",a:["Clean hands and surfaces, and keep raw foods separate","Use one board for raw meat and ready-to-eat food without cleaning","Leave prepared food out for as long as possible"],correct:0,why:"Good hygiene, separation, suitable temperature control and careful handling work together to reduce food-safety risks."},
{topic:"Oral Healthcare",q:"Which tool helps clean the surfaces of teeth?",a:["A hairbrush","A toothbrush","A toy block"],correct:1,why:"A toothbrush is designed to clean tooth surfaces. Use age-appropriate brushing guidance from a dental professional."},
{topic:"Oral Healthcare",q:"Which routine includes the two usual daily brushing times?",a:["Only after lunch","Only at weekends","In the morning and in the evening"],correct:2,why:"A regular morning and evening brushing routine helps keep teeth clean."},
{topic:"Oral Healthcare",q:"Why can regular dental check-ups be helpful?",a:["Dental professionals can check oral health and identify concerns","They mean brushing is no longer needed","They make teeth grow overnight"],correct:0,why:"Dental professionals can check oral health, provide preventive advice and identify concerns early."},
{topic:"Oral Healthcare",q:"How can an adult help a younger child brush safely and thoroughly?",a:["Ask the child to rush","Supervise and help with brushing technique","Tell the child to use an adult's toothbrush"],correct:1,why:"An adult can supervise, support technique and follow current local age-specific dental guidance."},
{topic:"Body Systems",q:"Which organs help take oxygen into the body?",a:["The knees","The teeth","The lungs"],correct:2,why:"The lungs bring oxygen into the body during breathing. Oxygen then enters the blood in the lungs."},
{topic:"Body Systems",q:"What is one important job of the heart?",a:["Pumping blood around the body","Breaking down food in the stomach","Making urine"],correct:0,why:"The heart is a pump that moves blood around the body, helping deliver oxygen and nutrients."},
{topic:"Body Systems",q:"Which statement best describes one job of the kidneys?",a:["They chew food","They help balance water and salts and remove wastes into urine","They move the arms and legs"],correct:1,why:"The kidneys help regulate water and salts in the body and remove some wastes into urine."},
{topic:"Body Systems",q:"Why do people not need special 'detox' cleanses to make their organs work?",a:["Because the body does not produce waste","Because only special drinks can clean organs","The body already has organs and systems that process substances and remove waste"],correct:2,why:"The liver, kidneys, lungs, digestive system and other organs perform normal processing and waste-removal jobs. Commercial cleanses are not needed for these functions."},
{topic:"Fitness",q:"Which is an example of movement?",a:["Dancing","Sitting still all day","Avoiding every activity"],correct:0,why:"Dancing is one way to move. Walking, wheeling, swimming, stretching and active play are other examples."},
{topic:"Fitness",q:"Which group contains different ways people can be active?",a:["Only running fast","Walking, wheeling, swimming and seated movement","Only competitive sports"],correct:1,why:"People can move in many ways. Activities can be adapted to different abilities, preferences and circumstances."},
{topic:"Fitness",q:"During a game, a child feels dizzy or unwell. What should they do?",a:["Hide it and keep going","Compete harder","Stop, tell a trusted adult and get help"],correct:2,why:"Feeling dizzy or unwell is a reason to stop activity and tell a trusted adult. Safety comes before continuing a game."},
{topic:"Fitness",q:"How could a movement game be adapted so more people can join?",a:["Offer seated options, a slower pace or adjusted rules","Make everyone move in exactly the same way","Remove rest breaks"],correct:0,why:"Different movement options, seated versions, slower pace and rest breaks can make activities more inclusive."},
{topic:"Nutrition",q:"Why do people eat different kinds of foods?",a:["Every food has exactly the same nutrients","Different foods provide different nutrients","Food variety does not matter"],correct:1,why:"Different foods can provide different nutrients. Variety can support a balanced way of eating."},
{topic:"Nutrition",q:"Which is the best example of food variety?",a:["Eating only one food every day","Choosing foods by their colour alone","Including a range of foods from different food groups"],correct:2,why:"A variety of foods from different food groups can provide a wider range of nutrients. Food choices also depend on culture, access, allergies and individual needs."},
{topic:"Nutrition",q:"What is a useful everyday drink for hydration?",a:["Water","An energy drink","A very sugary drink"],correct:0,why:"Water is a useful everyday drink for hydration. Individual needs can vary with age, activity and health."},
{topic:"Nutrition",q:"Your friend eats a different meal from you. What is a respectful thing to remember?",a:["Their meal must be wrong","Families have different cultures, preferences and needs; do not judge their meal","Everyone must eat exactly the same food"],correct:1,why:"Food choices can reflect culture, preferences, allergies, health needs and food access. Avoid judging or labelling another person's meal."}
];
const start=document.getElementById("hkw-quiz-start"),play=document.getElementById("hkw-quiz-play"),results=document.getElementById("hkw-quiz-results");
const topic=document.getElementById("hkw-quiz-topic"),count=document.getElementById("hkw-quiz-count"),progress=document.getElementById("hkw-quiz-progress"),question=document.getElementById("hkw-quiz-question"),options=document.getElementById("hkw-quiz-options"),feedback=document.getElementById("hkw-quiz-feedback"),check=document.getElementById("hkw-quiz-check"),next=document.getElementById("hkw-quiz-next"),back=document.getElementById("hkw-quiz-back");
let sequence=[],position=0,answers=new Map(),checked=false;
const byId=id=>document.getElementById(id);
function show(view){start.hidden=view!=="start";play.hidden=view!=="play";results.hidden=view!=="results";}
function begin(indices){sequence=indices.slice();position=0;answers=new Map();show("play");render();}
function render(){
 const item=questions[sequence[position]];
 topic.textContent=item.topic.toUpperCase();count.textContent="Question "+(position+1)+" of "+sequence.length;progress.max=sequence.length;progress.value=position;
 question.textContent=item.q;options.replaceChildren();feedback.hidden=true;feedback.textContent="";feedback.classList.remove("is-incorrect");checked=false;
 item.a.forEach((answer,index)=>{const label=document.createElement("label");label.className="hkw-quiz-option";const input=document.createElement("input");input.type="radio";input.name="hkw-quiz-answer";input.value=String(index);input.addEventListener("change",()=>{check.disabled=false;});const span=document.createElement("span");span.textContent=answer;label.append(input,span);options.append(label);});
 check.hidden=false;check.disabled=true;next.hidden=true;back.hidden=false;check.focus();
}
function submitAnswer(){
 if(checked)return;const selected=options.querySelector('input[name="hkw-quiz-answer"]:checked');if(!selected)return;
 const item=questions[sequence[position]],choice=Number(selected.value),correct=choice===item.correct;
 answers.set(sequence[position],choice);checked=true;
 options.querySelectorAll("input").forEach(input=>{input.disabled=true;});
 progress.value=position+1;
 feedback.hidden=false;feedback.classList.toggle("is-incorrect",!correct);
 const heading=document.createElement("strong");heading.textContent=correct?"That's right!":"Good try — let's learn from it.";
 const detail=document.createElement("p");detail.textContent="Best answer: "+item.a[item.correct]+". "+item.why;
 feedback.replaceChildren(heading,detail);check.hidden=true;next.hidden=false;next.textContent=position===sequence.length-1?"See my results":"Next question";next.focus();
}
function finish(){
 show("results");const total=sequence.length,correct=sequence.filter(i=>answers.get(i)===questions[i].correct).length;
 byId("hkw-quiz-score").textContent=correct+" out of "+total+" correct";
 byId("hkw-quiz-message").textContent=correct===total?"Excellent work. You can explore the explanations or try another round.":"Every question is a chance to learn. Review the notes below, then practise again whenever you like.";
 const topicBox=byId("hkw-quiz-topic-results");topicBox.replaceChildren();
 const names=[...new Set(sequence.map(i=>questions[i].topic))];
 names.forEach(name=>{const ids=sequence.filter(i=>questions[i].topic===name);const got=ids.filter(i=>answers.get(i)===questions[i].correct).length;const card=document.createElement("div");const strong=document.createElement("strong");strong.textContent=name;const line=document.createElement("span");line.textContent=got+" / "+ids.length+" correct";card.append(strong,line);topicBox.append(card);});
 const review=byId("hkw-quiz-review");review.replaceChildren();const missed=sequence.filter(i=>answers.get(i)!==questions[i].correct);
 if(!missed.length){const p=document.createElement("p");p.textContent="You answered every question correctly. Great learning!";review.append(p);}
 missed.forEach((i,index)=>{const item=questions[i],article=document.createElement("article");article.className="hkw-quiz-review";const heading=document.createElement("h4");heading.textContent=(index+1)+". "+item.q;const chosen=document.createElement("p");chosen.textContent="Your answer: "+(answers.has(i)?item.a[answers.get(i)]:"No answer");const correctLine=document.createElement("p");correctLine.textContent="Best answer: "+item.a[item.correct];const explanation=document.createElement("p");explanation.textContent=item.why;article.append(heading,chosen,correctLine,explanation);review.append(article);});
 byId("hkw-quiz-retry-missed").hidden=missed.length===0;
}
byId("hkw-quiz-begin").addEventListener("click",()=>begin(questions.map((_,i)=>i)));
check.addEventListener("click",submitAnswer);
next.addEventListener("click",()=>{if(position<sequence.length-1){position+=1;render();}else finish();});
back.addEventListener("click",()=>{show("start");byId("hkw-quiz-begin").focus();});
byId("hkw-quiz-restart").addEventListener("click",()=>begin(questions.map((_,i)=>i)));
byId("hkw-quiz-retry-missed").addEventListener("click",()=>begin(sequence.filter(i=>answers.get(i)!==questions[i].correct)));
byId("hkw-quiz-print").addEventListener("click",()=>window.print());
if(questions.length!==20)throw new Error("Healthy Kids World quiz must contain exactly 20 questions.");
})();