import { Component, ViewChild, ElementRef, AfterViewChecked, AfterViewInit } from '@angular/core';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Chart, ChartData, registerables } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';

Chart.register(...registerables);

interface AmortRow {
  month: number;
  emi: number;
  principalPaid: number;
  interestPaid: number;
  balance: number;
  highlight?: boolean;
}

@Component({
  selector: 'app-emi',
  templateUrl: './emi.component.html',
  styleUrls: ['./emi.component.css']
})
export class EmiComponent implements AfterViewChecked, AfterViewInit {
  loanAmount = 500000;
  annualRate = 10;
  tenureMonths = 60;
  emi = 0;
  totalInterest = 0;
  totalPayment = 0;
  amortization: AmortRow[] = [];
  prepaymentAmount = 0;
  prepaymentMonth = 12;

  private previousPrepaymentMonth: number = 12;
  @ViewChild('amortTable') amortTable!: ElementRef;
  private focusMonth: number | null = null;

  // Charts
  lineChartData = {
    labels: [] as string[],
    datasets: [{
      data: [] as number[],
      label: 'Remaining Balance',
      borderColor: '#2196f3',
      backgroundColor: 'rgba(33,150,243,0.2)',
      fill: true,
      tension: 0.4
    }]
  };
  lineChartOptions = { responsive: true };

  barChartData = {
    labels: [] as string[],
    datasets: [
      { label: 'Principal Paid', data: [], backgroundColor: '#4caf50' },
      { label: 'Interest Paid', data: [], backgroundColor: '#f44336' }
    ]
  };
  barChartOptions = { responsive: true };

  @ViewChild(BaseChartDirective) chart!: BaseChartDirective;

  // Loan Summary Pie Chart
  @ViewChild('loanPieChart') loanPieChartRef!: ElementRef;
  loanPieChart!: Chart;

  constructor() { this.calculateAll(); }

  ngAfterViewInit(): void { this.initLoanPieChart(); }

  ngAfterViewChecked(): void {
    if (this.focusMonth && this.amortTable) {
      const row = this.amortTable.nativeElement.querySelector(`#month-${this.focusMonth}`);
      if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
      this.focusMonth = null;
    }
  }

  private calculateEMI() {
    const P = this.loanAmount;
    const r = this.annualRate / 12 / 100;
    const N = this.tenureMonths;
    this.emi = r === 0 ? P / N : (P * r * Math.pow(1 + r, N)) / (Math.pow(1 + r, N) - 1);
    this.totalPayment = this.emi * N;
    this.totalInterest = this.totalPayment - P;
  }

  private generateAmortization(scrollPrepayment: boolean = false) {
    this.amortization = [];
    let balance = this.loanAmount;
    const r = this.annualRate / 12 / 100;

    for (let m = 1; m <= this.tenureMonths; m++) {
      let highlight = false;

      if (this.prepaymentAmount > 0 && m === this.prepaymentMonth) {
        balance = Math.max(0, balance - this.prepaymentAmount);
        highlight = true;
        if (scrollPrepayment) this.focusMonth = m;
      }

      const interest = balance * r;
      const principal = Math.min(balance, this.emi - interest);
      balance = Math.max(0, balance - principal);

      this.amortization.push({ month: m, emi: this.emi, principalPaid: principal, interestPaid: interest, balance, highlight });
      if (balance <= 0) break;
    }
  }

  private updateCharts() {
    const labels = this.amortization.map(r => `M${r.month}`);
    const balances = this.amortization.map(r => r.balance);
    const principal = this.amortization.map(r => r.principalPaid);
    const interest = this.amortization.map(r => r.interestPaid);

    this.lineChartData.labels = labels;
    this.lineChartData.datasets[0].data = balances;

    this.barChartData.labels = labels;
    this.barChartData.datasets[0].data = principal;
    this.barChartData.datasets[1].data = interest;

    this.updateLoanPieChart();

    // Force update for bar chart
    if (this.chart) this.chart.update();
  }

  calculateAll(changedField: 'prepaymentMonth' | 'other' = 'other') {
    this.calculateEMI();
    const scroll = changedField === 'prepaymentMonth' && this.prepaymentMonth !== this.previousPrepaymentMonth;
    this.generateAmortization(scroll);
    this.updateCharts();
    if (changedField === 'prepaymentMonth') this.previousPrepaymentMonth = this.prepaymentMonth;
  }

  private initLoanPieChart() {
    const data: ChartData<'pie'> = {
      labels: ['Principal', 'Interest'],
      datasets: [{
        data: [this.loanAmount, this.totalInterest],
        backgroundColor: ['#4caf50', '#f44336'],
        hoverOffset: 20
      }]
    };

    this.loanPieChart = new Chart(this.loanPieChartRef.nativeElement, {
      type: 'pie',
      data,
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { boxWidth: 12, padding: 20 }
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const value = context.raw as number;
                return `${context.label}: ₹${value.toLocaleString()}`;
              }
            }
          }
        }
      }
    });
  }

  private updateLoanPieChart() {
    if (!this.loanPieChart) return;
    this.loanPieChart.data.datasets[0].data = [this.loanAmount, this.totalInterest];
    this.loanPieChart.update();
  }

  exportPDF() {
    const doc = new jsPDF();
    doc.text('EMI Summary', 10, 10);
    doc.text(`Loan: ₹${this.loanAmount}`, 10, 20);
    doc.text(`Principal: ₹${this.loanAmount}`, 10, 26);
    doc.text(`Rate: ${this.annualRate}%`, 10, 32);
    doc.text(`Tenure: ${this.tenureMonths} months`, 10, 38);
    doc.text(`EMI: ₹${this.emi.toFixed(2)}`, 10, 44);
    doc.text(`Total Interest: ₹${this.totalInterest.toFixed(2)}`, 10, 50);
    autoTable(doc, {
      startY: 60,
      head: [['Month', 'EMI', 'Principal', 'Interest', 'Balance']],
      body: this.amortization.map(r => [r.month, r.emi.toFixed(2), r.principalPaid.toFixed(2), r.interestPaid.toFixed(2), r.balance.toFixed(2)])
    });
    doc.save('emi-summary.pdf');
  }

  exportExcel() {
    const ws = XLSX.utils.json_to_sheet(this.amortization.map(r => ({
      Month: r.month, EMI: r.emi, Principal: r.principalPaid, Interest: r.interestPaid, Balance: r.balance
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Amortization');
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    saveAs(new Blob([wbout], { type: 'application/octet-stream' }), 'amortization.xlsx');
  }
}
