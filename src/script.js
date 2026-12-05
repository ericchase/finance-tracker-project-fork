const balanceTxt = document.querySelector("#balance");
const incomeTxt = document.querySelector("#income");
const expenseTxt = document.querySelector("#expense");

const addBtn = document.querySelector("#add-btn");
const cancelBtn = document.querySelector("#cancel-btn");

const headerSection = document.querySelector("#head-section");
const mainSection = document.querySelector("#main-section");
const historicSection = document.querySelector("#historic-section");
const transactionSection = document.querySelector("#transaction-section");

const incomeBtn = document.querySelector("#income-btn");
const expenseBtn = document.querySelector("#expense-btn");

const incomeCategoriesDiv = document.querySelector("#income-categorie");
const expenseCategoriesDiv = document.querySelector("#expense-categorie");

const incomeBtnCategories = document.querySelectorAll(".incomeBtn");
const expenseBtnCategories = document.querySelectorAll(".expenseBtn");

const inputCardDiv = document.querySelector("#input-card");
const transactionValueTxt = document.querySelector("#transaction-value");
const confirmTransactionBtn = document.querySelector("#confirmBtn");
const removeNumBtn = document.querySelector("#removeBtn");
const numpadDiv = document.querySelector("#numpad");


class TransactionDOM {

  addTransactionNode(id, item) {
    const html = /* HTML */ `
      <div id="${id}" class="${item.type}">
        <span>${this.GetTypeTxt(item)}</span>
        <span>${this.GetCategorieTxt(item)}</span>
        <span>${this.GetTransactionTxt(item)}</span>
      </div>
    `;

    historicSection.insertAdjacentHTML('beforeend', html);
  }

  GetBalanceTxt() {
    return `$${transactionMap.GetCurrentBalance()}`;
  }

  GetIncomeTxt() {
    return `$${transactionMap.GetIncomeValue()}`;
  }

  GetExpenseTxt() {
    return `$${transactionMap.GetExpenseValue()}`;
  }
  
  GetTypeTxt(item) {
    return `${item.type}`;
  }
  
  GetCategorieTxt(item) {
    return `${item.categorie}`;
  }
  
  GetTransactionTxt(item) {
    return `$${item.value}`;
  }

}

const transactionMap = new TransactionMap();
const transactionDom = new TransactionDOM();

addBtn.addEventListener('click', () => {
  headerSection.style.display = "none";
  mainSection.style.display = "none";
  transactionSection.style.display = "block";
  historicSection.style.display = "none";
});

incomeBtnCategories.forEach(btn => {
  btn.addEventListener('click', () => {
    removeClass(incomeBtnCategories, "selected");
    inputCardDiv.classList.remove("hidden");
    
    btn.classList.add("selected");
  })
})

expenseBtnCategories.forEach(btn => {
  btn.addEventListener('click', () => {
    removeClass(expenseBtnCategories, "selected");
    inputCardDiv.classList.remove("hidden");
    
    btn.classList.add("selected");
  })
})

cancelBtn.addEventListener('click', () => {
  headerSection.style.display = "block";
  mainSection.style.display = "block";
  historicSection.style.display = "grid";
  transactionSection.style.display = "none";

  ResetInput(transactionValueTxt);
  removeClass(expenseBtnCategories, "selected");
  removeClass(incomeBtnCategories, "selected");
  inputCardDiv.classList.add("hidden");
})

incomeBtn.addEventListener("click", () => {
  selectType("income");
  incomeCategoriesDiv.style.display = "grid";
  expenseCategoriesDiv.style.display = "none";

  removeClass(expenseBtnCategories, "selected");
  inputCardDiv.classList.add("hidden");
})

expenseBtn.addEventListener("click", () => {
  selectType("expense");
  expenseCategoriesDiv.style.display = "grid";
  incomeCategoriesDiv.style.display = "none";

  removeClass(incomeBtnCategories, "selected");
  inputCardDiv.classList.add("hidden");
})

numpadDiv.addEventListener('click', (event) => {
  if (event.target instanceof HTMLButtonElement && (event.target.hasAttribute('value') || event.target.hasAttribute('data-action'))) {
    const buttonValue = event.target.value;
    // currentValue can be "123+456" idk if its a problem. but i was thinking to make it different next time
    const currentValue = transactionValueTxt.textContent;
    const buttonAction = event.target.dataset.action;
    
    if ((buttonValue === "." && currentValue.includes(".")) || (buttonAction === "add" && currentValue.includes("+"))) {
      return;
    }  
    // if a comma is added the number should have only 2 numbers after the comma, length would be 4. 1,23
    if (currentValue.length < 15) {
      if (currentValue === '0' && buttonValue != ".") {
        transactionValueTxt.textContent = buttonValue;
      } else {
        transactionValueTxt.textContent += buttonValue;
      }
    }

    //need two values to make a sum, return the sum, show it in transactionValueTxt and kaboom!
    if (buttonAction == "add") {
      transactionValueTxt.textContent += '+';
      confirmTransactionBtn.textContent = "=";
      
      num1 = Number.parseFloat(firstValue);
      num2 = Number.parseFloat(secondNumber);
      const sumNumbers = num1 + num2;
      transactionValueTxt.textContent = sumNumbers.toString(); 
    }
  }
});

removeNumBtn.addEventListener('click', () => {
  const currentValue = transactionValueTxt.textContent;
  if (currentValue === "0") {
    transactionValueTxt.textContent = currentValue;
  } else {
    transactionValueTxt.textContent = currentValue.slice(0, -1) || "0";
  }
})

confirmTransactionBtn.addEventListener('click', () => {
  const value = Number.parseFloat(transactionValueTxt.textContent);
  const type = GetSelectedType(incomeBtn, expenseBtn);
  const categorie = GetSelectedCategorie(incomeBtnCategories, expenseBtnCategories);

  if (value === 0) {
    window.alert('You need to enter a value!');
    return;
  }
  
  const { id, item } = transactionMap.addTransaction(value, type, categorie);
  transactionDom.addTransactionNode(id, item);

  balanceTxt.textContent = transactionDom.GetBalanceTxt();
  incomeTxt.textContent = transactionDom.GetIncomeTxt();
  expenseTxt.textContent = transactionDom.GetExpenseTxt();
  
  ResetInput(transactionValueTxt);
  headerSection.style.display = "block";
  mainSection.style.display = "block";
  transactionSection.style.display = "none";
  historicSection.style.display = "grid";
  removeClass(expenseBtnCategories, "selected");
  removeClass(incomeBtnCategories, "selected");
  inputCardDiv.classList.add("hidden");
})

selectType("income");