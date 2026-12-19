(function () {
  'use strict';

  var HTML_PAGE = function (heading) {
    return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${heading}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; background: #0f1220; color: #f2f4fb; }
    .app { width: min(460px, 92vw); padding: 28px; border-radius: 24px; background: #181c2e; box-shadow: 0 24px 60px rgba(0,0,0,.45); }
    h1 { margin: 0 0 18px; font-size: 24px; }
    form { display: flex; gap: 8px; }
    input { flex: 1; padding: 12px 14px; border-radius: 12px; border: 1px solid #2c3350; background: #101424; color: inherit; font-size: 15px; }
    button { padding: 12px 16px; border: 0; border-radius: 12px; background: linear-gradient(135deg, #7c5cff, #22d3ee); color: #07080d; font-weight: 700; cursor: pointer; }
    ul { list-style: none; margin: 18px 0 0; padding: 0; display: grid; gap: 8px; }
    li { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 12px 14px; border-radius: 12px; background: #101424; border: 1px solid #242a44; cursor: pointer; }
    li.done span { text-decoration: line-through; opacity: .45; }
    .del { background: none; color: #ff7b7b; padding: 4px 8px; font-size: 18px; }
  </style>
</head>
<body>
  <main class="app">
    <h1>${heading}</h1>
    <form id="form">
      <input id="input" placeholder="Новая задача…" autocomplete="off" required>
      <button type="submit">Добавить</button>
    </form>
    <ul id="list"></ul>
  </main>
  <script>
    const form = document.getElementById("form");
    const input = document.getElementById("input");
    const list = document.getElementById("list");

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      const item = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = text;
      item.append(label);
      item.addEventListener("click", () => item.classList.toggle("done"));
      const remove = document.createElement("button");
      remove.className = "del";
      remove.type = "button";
      remove.textContent = "×";
      remove.addEventListener("click", (event) => { event.stopPropagation(); item.remove(); });
      item.append(remove);
      list.append(item);
      input.value = "";
      input.focus();
    });
  <\/script>
</body>
</html>`;
  };

  var HTML_FIZZ = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FizzBuzz</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0f1220; color: #f2f4fb; font-family: system-ui, sans-serif; }
    ol { columns: 5; column-gap: 28px; padding: 24px 32px; margin: 0; line-height: 1.7; font-variant-numeric: tabular-nums; }
    li::marker { color: #8b7cff; }
  </style>
</head>
<body>
  <ol id="out"></ol>
  <script>
    const out = document.getElementById("out");
    for (let i = 1; i <= 100; i++) {
      const li = document.createElement("li");
      li.value = i;
      li.textContent = i % 15 === 0 ? "FizzBuzz" : i % 3 === 0 ? "Fizz" : i % 5 === 0 ? "Buzz" : "";
      out.append(li);
    }
  <\/script>
</body>
</html>`;

  var LANGS = [
    {
      id: 'python', name: 'Python', ext: 'py', filename: 'main.py', family: 'python', defaultTask: 'hello',
      hello: `print("Привет, мир!")`,
      fizzbuzz: `for i in range(1, 101):
    if i % 15 == 0:
        print("FizzBuzz")
    elif i % 3 == 0:
        print("Fizz")
    elif i % 5 == 0:
        print("Buzz")
    else:
        print(i)`,
      scaffold: `# Задача: {{task}}


def solve(data):
    # TODO: реализация
    return data


if __name__ == "__main__":
    print(solve("пример данных"))`,
      extras: {
        calc: `def calculate(a, op, b):
    if op == "+":
        return a + b
    if op == "-":
        return a - b
    if op == "*":
        return a * b
    if op == "/":
        if b == 0:
            raise ZeroDivisionError("Деление на ноль")
        return a / b
    raise ValueError(f"Неизвестная операция: {op}")


def main():
    print("Калькулятор: введите выражение, например 12 * 4")
    while True:
        expr = input("> ").strip()
        if expr.lower() in {"выход", "exit", "q"}:
            break
        try:
            a, op, b = expr.split()
            result = calculate(float(a), op, float(b))
            print(f"= {result:g}")
        except (ValueError, ZeroDivisionError) as error:
            print(f"Ошибка: {error}")


if __name__ == "__main__":
    main()`,
        sort: `numbers = [5, 2, 9, 1, 7, 3]

# Встроенная сортировка Timsort — O(n log n)
ascending = sorted(numbers)
descending = sorted(numbers, reverse=True)

print("По возрастанию:", ascending)
print("По убыванию:  ", descending)

# Сортировка списка словарей по ключу
people = [{"name": "Анна", "age": 28}, {"name": "Иван", "age": 21}]
print(sorted(people, key=lambda person: person["age"]))`,
        fib: `def fibonacci(n):
    a, b = 0, 1
    result = []
    for _ in range(n):
        result.append(a)
        a, b = b, a + b
    return result


print(fibonacci(10))`,
        server: `from http.server import BaseHTTPRequestHandler, HTTPServer


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write("<h1>Привет с локального сервера!</h1>".encode("utf-8"))


if __name__ == "__main__":
    print("Сервер: http://localhost:8000")
    HTTPServer(("localhost", 8000), Handler).serve_forever()`,
        file: `from pathlib import Path

path = Path("notes.txt")
path.write_text("Первая строка\\nВторая строка\\n", encoding="utf-8")
print(path.read_text(encoding="utf-8"))`,
        class: `class Person:
    def __init__(self, name, age):
        self.name = name
        self.age = age

    def greet(self):
        return f"Привет, меня зовут {self.name}, мне {self.age} лет"


person = Person("Анна", 28)
print(person.greet())`
      }
    },
    {
      id: 'javascript', name: 'JavaScript', ext: 'js', filename: 'main.js', family: 'js', defaultTask: 'hello', run: 'js',
      hello: `console.log("Привет, мир!");`,
      fizzbuzz: `for (let i = 1; i <= 100; i++) {
  if (i % 15 === 0) console.log("FizzBuzz");
  else if (i % 3 === 0) console.log("Fizz");
  else if (i % 5 === 0) console.log("Buzz");
  else console.log(i);
}`,
      scaffold: `// Задача: {{task}}
function solve(data) {
  // TODO: реализация
  return data;
}

console.log(solve("пример данных"));`,
      extras: {
        calc: `function calculate(a, op, b) {
  switch (op) {
    case "+": return a + b;
    case "-": return a - b;
    case "*": return a * b;
    case "/":
      if (b === 0) throw new Error("Деление на ноль");
      return a / b;
    default:
      throw new Error("Неизвестная операция: " + op);
  }
}

console.log(calculate(12, "*", 4));
console.log(calculate(7, "+", 5));`,
        sort: `const numbers = [5, 2, 9, 1, 7, 3];

// Сортировка по возрастанию (копия массива, чтобы не менять исходный)
const ascending = [...numbers].sort((a, b) => a - b);
const descending = [...numbers].sort((a, b) => b - a);

console.log("По возрастанию:", ascending);
console.log("По убыванию:", descending);`,
        fib: `function fibonacci(n) {
  const result = [];
  let a = 0, b = 1;
  for (let i = 0; i < n; i++) {
    result.push(a);
    [a, b] = [b, a + b];
  }
  return result;
}

console.log(fibonacci(10));`,
        server: `const http = require("node:http");

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end("<h1>Привет с локального сервера!</h1>");
});

server.listen(8000, () => {
  console.log("Сервер: http://localhost:8000");
});`,
        file: `const fs = require("node:fs");

fs.writeFileSync("notes.txt", "Первая строка\\nВторая строка\\n", "utf8");
console.log(fs.readFileSync("notes.txt", "utf8"));`,
        class: `class Person {
  constructor(name, age) {
    this.name = name;
    this.age = age;
  }

  greet() {
    return "Привет, меня зовут " + this.name + ", мне " + this.age + " лет";
  }
}

console.log(new Person("Анна", 28).greet());`
      }
    },
    {
      id: 'typescript', name: 'TypeScript', ext: 'ts', filename: 'main.ts', family: 'js', defaultTask: 'hello',
      hello: `const greeting: string = "Привет, мир!";
console.log(greeting);`,
      fizzbuzz: `for (let i: number = 1; i <= 100; i++) {
  const line: string =
    i % 15 === 0 ? "FizzBuzz" :
    i % 3 === 0 ? "Fizz" :
    i % 5 === 0 ? "Buzz" : String(i);
  console.log(line);
}`,
      scaffold: `// Задача: {{task}}
function solve(data: string): string {
  // TODO: реализация
  return data;
}

console.log(solve("пример данных"));`,
      extras: {
        sort: `const numbers: number[] = [5, 2, 9, 1, 7, 3];
const ascending: number[] = [...numbers].sort((a, b) => a - b);
console.log(ascending);

interface Person {
  name: string;
  age: number;
}

const people: Person[] = [
  { name: "Анна", age: 28 },
  { name: "Иван", age: 21 },
];
console.log(people.sort((a, b) => a.age - b.age));`,
        calc: `type Operator = "+" | "-" | "*" | "/";

function calculate(a: number, op: Operator, b: number): number {
  switch (op) {
    case "+": return a + b;
    case "-": return a - b;
    case "*": return a * b;
    case "/":
      if (b === 0) throw new Error("Деление на ноль");
      return a / b;
  }
}

console.log(calculate(12, "*", 4));`
      }
    },
    {
      id: 'html', name: 'HTML + CSS', ext: 'html', filename: 'index.html', family: 'html', defaultTask: 'page', run: 'html',
      hello: `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Привет, мир</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; background: #0f1220; color: #f2f4fb; }
    h1 { font-size: clamp(32px, 8vw, 72px); margin: 0; background: linear-gradient(135deg, #7c5cff, #22d3ee); -webkit-background-clip: text; background-clip: text; color: transparent; }
  </style>
</head>
<body>
  <h1>Привет, мир!</h1>
</body>
</html>`,
      fizzbuzz: HTML_FIZZ,
      scaffold: function (task) { return HTML_PAGE(escapeHtml(task || 'Мои задачи')); },
      extras: {
        page: function (task) {
          var title = 'Мои задачи';
          if (/портфолио/i.test(task)) title = 'Портфолио';
          else if (/лендинг|визитк/i.test(task)) title = 'Лендинг';
          else if (/todo|заметк|список дел|задач/i.test(task)) title = 'Мои задачи';
          return HTML_PAGE(title);
        }
      }
    },
    {
      id: 'cpp', name: 'C++', ext: 'cpp', filename: 'main.cpp', family: 'c', defaultTask: 'hello',
      hello: `#include <iostream>

int main() {
    std::cout << "Привет, мир!" << std::endl;
    return 0;
}`,
      fizzbuzz: `#include <iostream>

int main() {
    for (int i = 1; i <= 100; ++i) {
        if (i % 15 == 0) std::cout << "FizzBuzz\\n";
        else if (i % 3 == 0) std::cout << "Fizz\\n";
        else if (i % 5 == 0) std::cout << "Buzz\\n";
        else std::cout << i << '\\n';
    }
    return 0;
}`,
      scaffold: `#include <iostream>
#include <string>

// Задача: {{task}}
std::string solve(const std::string& data) {
    // TODO: реализация
    return data;
}

int main() {
    std::cout << solve("пример данных") << std::endl;
    return 0;
}`,
      extras: {
        calc: `#include <iostream>
#include <stdexcept>

double calculate(double a, char op, double b) {
    switch (op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/':
            if (b == 0) throw std::runtime_error("Деление на ноль");
            return a / b;
        default: throw std::runtime_error("Неизвестная операция");
    }
}

int main() {
    double a, b;
    char op;
    std::cout << "Введите выражение (например, 12 * 4): ";
    if (std::cin >> a >> op >> b) {
        try {
            std::cout << "= " << calculate(a, op, b) << std::endl;
        } catch (const std::exception& e) {
            std::cout << "Ошибка: " << e.what() << std::endl;
        }
    }
    return 0;
}`,
        sort: `#include <algorithm>
#include <iostream>
#include <vector>

int main() {
    std::vector<int> numbers = {5, 2, 9, 1, 7, 3};
    std::sort(numbers.begin(), numbers.end());
    for (int n : numbers) std::cout << n << ' ';
    std::cout << '\\n';
    return 0;
}`,
        fib: `#include <iostream>
#include <vector>

std::vector<long long> fibonacci(int n) {
    std::vector<long long> result;
    long long a = 0, b = 1;
    for (int i = 0; i < n; ++i) {
        result.push_back(a);
        long long next = a + b;
        a = b;
        b = next;
    }
    return result;
}

int main() {
    for (long long value : fibonacci(10)) std::cout << value << ' ';
    std::cout << '\\n';
    return 0;
}`
      }
    },
    {
      id: 'csharp', name: 'C#', ext: 'cs', filename: 'Program.cs', family: 'c', defaultTask: 'hello',
      hello: `using System;

class Program {
    static void Main() {
        Console.WriteLine("Привет, мир!");
    }
}`,
      fizzbuzz: `using System;

class Program {
    static void Main() {
        for (int i = 1; i <= 100; i++) {
            if (i % 15 == 0) Console.WriteLine("FizzBuzz");
            else if (i % 3 == 0) Console.WriteLine("Fizz");
            else if (i % 5 == 0) Console.WriteLine("Buzz");
            else Console.WriteLine(i);
        }
    }
}`,
      scaffold: `using System;

class Program {
    // Задача: {{task}}
    static string Solve(string data) {
        // TODO: реализация
        return data;
    }

    static void Main() {
        Console.WriteLine(Solve("пример данных"));
    }
}`,
      extras: {
        calc: `using System;

class Program {
    static double Calculate(double a, char op, double b) => op switch {
        '+' => a + b,
        '-' => a - b,
        '*' => a * b,
        '/' => b != 0 ? a / b : throw new DivideByZeroException("Деление на ноль"),
        _ => throw new ArgumentException("Неизвестная операция: " + op)
    };

    static void Main() {
        Console.Write("Введите выражение (например, 12 * 4): ");
        var parts = (Console.ReadLine() ?? "").Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length == 3) {
            try {
                double a = double.Parse(parts[0]);
                double b = double.Parse(parts[2]);
                Console.WriteLine("= " + Calculate(a, parts[1][0], b));
            } catch (Exception error) {
                Console.WriteLine("Ошибка: " + error.Message);
            }
        }
    }
}`,
        sort: `using System;
using System.Linq;

class Program {
    static void Main() {
        int[] numbers = { 5, 2, 9, 1, 7, 3 };
        Console.WriteLine(string.Join(" ", numbers.OrderBy(n => n)));
    }
}`
      }
    },
    {
      id: 'java', name: 'Java', ext: 'java', filename: 'Main.java', family: 'c', defaultTask: 'hello',
      hello: `public class Main {
    public static void main(String[] args) {
        System.out.println("Привет, мир!");
    }
}`,
      fizzbuzz: `public class Main {
    public static void main(String[] args) {
        for (int i = 1; i <= 100; i++) {
            if (i % 15 == 0) System.out.println("FizzBuzz");
            else if (i % 3 == 0) System.out.println("Fizz");
            else if (i % 5 == 0) System.out.println("Buzz");
            else System.out.println(i);
        }
    }
}`,
      scaffold: `public class Main {
    // Задача: {{task}}
    static String solve(String data) {
        // TODO: реализация
        return data;
    }

    public static void main(String[] args) {
        System.out.println(solve("пример данных"));
    }
}`,
      extras: {
        calc: `import java.util.Scanner;

public class Main {
    static double calculate(double a, char op, double b) {
        return switch (op) {
            case '+' -> a + b;
            case '-' -> a - b;
            case '*' -> a * b;
            case '/' -> {
                if (b == 0) throw new ArithmeticException("Деление на ноль");
                yield a / b;
            }
            default -> throw new IllegalArgumentException("Неизвестная операция: " + op);
        };
    }

    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        System.out.print("Введите выражение (например, 12 * 4): ");
        if (scanner.hasNextDouble()) {
            double a = scanner.nextDouble();
            char op = scanner.next().charAt(0);
            double b = scanner.nextDouble();
            try {
                System.out.println("= " + calculate(a, op, b));
            } catch (RuntimeException error) {
                System.out.println("Ошибка: " + error.getMessage());
            }
        }
    }
}`,
        sort: `import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int[] numbers = {5, 2, 9, 1, 7, 3};
        Arrays.sort(numbers);
        System.out.println(Arrays.toString(numbers));
    }
}`
      }
    },
    {
      id: 'go', name: 'Go', ext: 'go', filename: 'main.go', family: 'c', defaultTask: 'hello',
      hello: `package main

import "fmt"

func main() {
    fmt.Println("Привет, мир!")
}`,
      fizzbuzz: `package main

import "fmt"

func main() {
    for i := 1; i <= 100; i++ {
        switch {
        case i%15 == 0:
            fmt.Println("FizzBuzz")
        case i%3 == 0:
            fmt.Println("Fizz")
        case i%5 == 0:
            fmt.Println("Buzz")
        default:
            fmt.Println(i)
        }
    }
}`,
      scaffold: `package main

import "fmt"

// Задача: {{task}}
func solve(data string) string {
    // TODO: реализация
    return data
}

func main() {
    fmt.Println(solve("пример данных"))
}`,
      extras: {
        server: `package main

import (
    "fmt"
    "net/http"
)

func main() {
    http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
        fmt.Fprint(w, "<h1>Привет с локального сервера!</h1>")
    })
    fmt.Println("Сервер: http://localhost:8000")
    http.ListenAndServe(":8000", nil)
}`,
        sort: `package main

import (
    "fmt"
    "sort"
)

func main() {
    numbers := []int{5, 2, 9, 1, 7, 3}
    sort.Ints(numbers)
    fmt.Println(numbers)
}`,
        fib: `package main

import "fmt"

func fibonacci(n int) []int {
    result := make([]int, 0, n)
    a, b := 0, 1
    for i := 0; i < n; i++ {
        result = append(result, a)
        a, b = b, a+b
    }
    return result
}

func main() {
    fmt.Println(fibonacci(10))
}`
      }
    },
    {
      id: 'rust', name: 'Rust', ext: 'rs', filename: 'main.rs', family: 'c', defaultTask: 'hello',
      hello: `fn main() {
    println!("Привет, мир!");
}`,
      fizzbuzz: `fn main() {
    for i in 1..=100 {
        match (i % 3, i % 5) {
            (0, 0) => println!("FizzBuzz"),
            (0, _) => println!("Fizz"),
            (_, 0) => println!("Buzz"),
            _ => println!("{}", i),
        }
    }
}`,
      scaffold: `// Задача: {{task}}
fn solve(data: &str) -> String {
    // TODO: реализация
    data.to_string()
}

fn main() {
    println!("{}", solve("пример данных"));
}`,
      extras: {
        fib: `fn fibonacci(n: usize) -> Vec<u64> {
    let mut result = Vec::with_capacity(n);
    let (mut a, mut b) = (0u64, 1u64);
    for _ in 0..n {
        result.push(a);
        let next = a + b;
        a = b;
        b = next;
    }
    result
}

fn main() {
    println!("{:?}", fibonacci(10));
}`,
        sort: `fn main() {
    let mut numbers = vec![5, 2, 9, 1, 7, 3];
    numbers.sort();
    println!("{:?}", numbers);
}`
      }
    },
    {
      id: 'php', name: 'PHP', ext: 'php', filename: 'index.php', family: 'c', defaultTask: 'hello',
      hello: `<?php
echo "Привет, мир!\\n";`,
      fizzbuzz: `<?php
for ($i = 1; $i <= 100; $i++) {
    if ($i % 15 === 0) echo "FizzBuzz\\n";
    elseif ($i % 3 === 0) echo "Fizz\\n";
    elseif ($i % 5 === 0) echo "Buzz\\n";
    else echo $i . "\\n";
}`,
      scaffold: `<?php
// Задача: {{task}}
function solve(string $data): string {
    // TODO: реализация
    return $data;
}

echo solve("пример данных") . "\\n";`,
      extras: {
        sort: `<?php
$numbers = [5, 2, 9, 1, 7, 3];
sort($numbers);
echo implode(" ", $numbers) . "\\n";`,
        fib: `<?php
function fibonacci(int $n): array {
    $result = [];
    $a = 0;
    $b = 1;
    for ($i = 0; $i < $n; $i++) {
        $result[] = $a;
        [$a, $b] = [$b, $a + $b];
    }
    return $result;
}

echo implode(", ", fibonacci(10)) . "\\n";`,
        server: `<?php
// Запуск встроенного сервера: php -S localhost:8000 index.php
header("Content-Type: text/html; charset=utf-8");
echo "<h1>Привет с локального сервера!</h1>";`
      }
    },
    {
      id: 'ruby', name: 'Ruby', ext: 'rb', filename: 'main.rb', family: 'c', defaultTask: 'hello',
      hello: `puts "Привет, мир!"`,
      fizzbuzz: `(1..100).each do |i|
  if (i % 15).zero?
    puts "FizzBuzz"
  elsif (i % 3).zero?
    puts "Fizz"
  elsif (i % 5).zero?
    puts "Buzz"
  else
    puts i
  end
end`,
      scaffold: `# Задача: {{task}}
def solve(data)
  # TODO: реализация
  data
end

puts solve("пример данных")`,
      extras: {
        sort: `numbers = [5, 2, 9, 1, 7, 3]
puts numbers.sort.join(" ")
puts numbers.sort.reverse.join(" ")`,
        fib: `def fibonacci(n)
  result = []
  a, b = 0, 1
  n.times do
    result << a
    a, b = b, a + b
  end
  result
end

puts fibonacci(10).join(", ")`
      }
    },
    {
      id: 'swift', name: 'Swift', ext: 'swift', filename: 'main.swift', family: 'c', defaultTask: 'hello',
      hello: `print("Привет, мир!")`,
      fizzbuzz: `for i in 1...100 {
    if i % 15 == 0 {
        print("FizzBuzz")
    } else if i % 3 == 0 {
        print("Fizz")
    } else if i % 5 == 0 {
        print("Buzz")
    } else {
        print(i)
    }
}`,
      scaffold: `import Foundation

// Задача: {{task}}
func solve(_ data: String) -> String {
    // TODO: реализация
    return data
}

print(solve("пример данных"))`,
      extras: {
        fib: `func fibonacci(_ n: Int) -> [Int] {
    var result: [Int] = []
    var (a, b) = (0, 1)
    for _ in 0..<n {
        result.append(a)
        (a, b) = (b, a + b)
    }
    return result
}

print(fibonacci(10))`,
        sort: `let numbers = [5, 2, 9, 1, 7, 3]
print(numbers.sorted())
print(numbers.sorted(by: >))`
      }
    },
    {
      id: 'kotlin', name: 'Kotlin', ext: 'kt', filename: 'Main.kt', family: 'c', defaultTask: 'hello',
      hello: `fun main() {
    println("Привет, мир!")
}`,
      fizzbuzz: `fun main() {
    for (i in 1..100) {
        when {
            i % 15 == 0 -> println("FizzBuzz")
            i % 3 == 0 -> println("Fizz")
            i % 5 == 0 -> println("Buzz")
            else -> println(i)
        }
    }
}`,
      scaffold: `// Задача: {{task}}
fun solve(data: String): String {
    // TODO: реализация
    return data
}

fun main() {
    println(solve("пример данных"))
}`,
      extras: {
        fib: `fun fibonacci(n: Int): List<Int> {
    val result = mutableListOf<Int>()
    var a = 0
    var b = 1
    repeat(n) {
        result.add(a)
        val next = a + b
        a = b
        b = next
    }
    return result
}

fun main() {
    println(fibonacci(10))
}`,
        sort: `fun main() {
    val numbers = listOf(5, 2, 9, 1, 7, 3)
    println(numbers.sorted())
    println(numbers.sortedDescending())
}`
      }
    },
    {
      id: 'sql', name: 'SQL', ext: 'sql', filename: 'query.sql', family: 'sql', defaultTask: 'query',
      hello: `SELECT 'Привет, мир!' AS greeting;`,
      fizzbuzz: `WITH numbers AS (
    SELECT 1 AS n
    UNION ALL
    SELECT n + 1 FROM numbers WHERE n < 100
)
SELECT
    n,
    CASE
        WHEN n % 15 = 0 THEN 'FizzBuzz'
        WHEN n % 3 = 0 THEN 'Fizz'
        WHEN n % 5 = 0 THEN 'Buzz'
        ELSE CAST(n AS VARCHAR(10))
    END AS result
FROM numbers;`,
      scaffold: `-- Задача: {{task}}
-- Замените таблицу и поля на свои
SELECT *
FROM your_table
LIMIT 10;`,
      extras: {
        query: `CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO users (name, email) VALUES
    ('Анна', 'anna@example.com'),
    ('Иван', 'ivan@example.com'),
    ('Мария', 'maria@example.com');

SELECT id, name, email
FROM users
WHERE name LIKE 'А%'
ORDER BY name;

SELECT COUNT(*) AS total_users FROM users;`
      }
    },
    {
      id: 'bash', name: 'Bash', ext: 'sh', filename: 'script.sh', family: 'bash', defaultTask: 'backup',
      hello: `echo "Привет, мир!"`,
      fizzbuzz: `for i in $(seq 1 100); do
  if (( i % 15 == 0 )); then echo "FizzBuzz"
  elif (( i % 3 == 0 )); then echo "Fizz"
  elif (( i % 5 == 0 )); then echo "Buzz"
  else echo "$i"; fi
done`,
      scaffold: `#!/usr/bin/env bash
set -euo pipefail

# Задача: {{task}}
main() {
    echo "TODO: реализация"
}

main "$@"`,
      extras: {
        backup: `#!/usr/bin/env bash
set -euo pipefail

# Создаёт резервную копию всех .txt файлов из указанной папки
SOURCE_DIR="\${1:-.}"
TARGET_DIR="\${2:-backup_\$(date +%Y-%m-%d)}"

mkdir -p "$TARGET_DIR"
count=0

while IFS= read -r -d '' file; do
    cp "$file" "$TARGET_DIR/"
    count=$((count + 1))
done < <(find "$SOURCE_DIR" -maxdepth 1 -type f -name '*.txt' -print0)

echo "Скопировано файлов: $count → $TARGET_DIR"`
      }
    },
    {
      id: 'lua', name: 'Lua', ext: 'lua', filename: 'main.lua', family: 'lua', defaultTask: 'hello',
      hello: `print("Привет, мир!")`,
      fizzbuzz: `for i = 1, 100 do
    if i % 15 == 0 then
        print("FizzBuzz")
    elseif i % 3 == 0 then
        print("Fizz")
    elseif i % 5 == 0 then
        print("Buzz")
    else
        print(i)
    end
end`,
      scaffold: `-- Задача: {{task}}
local function solve(data)
    -- TODO: реализация
    return data
end

print(solve("пример данных"))`,
      extras: {
        fib: `local function fibonacci(n)
    local result = {}
    local a, b = 0, 1
    for _ = 1, n do
        table.insert(result, a)
        a, b = b, a + b
    end
    return result
end

print(table.concat(fibonacci(10), ", "))`
      }
    },
    {
      id: 'r', name: 'R', ext: 'R', filename: 'analysis.R', family: 'r', defaultTask: 'stats',
      hello: `cat("Привет, мир!\\n")`,
      fizzbuzz: `for (i in 1:100) {
  if (i %% 15 == 0) {
    cat("FizzBuzz\\n")
  } else if (i %% 3 == 0) {
    cat("Fizz\\n")
  } else if (i %% 5 == 0) {
    cat("Buzz\\n")
  } else {
    cat(i, "\\n")
  }
}`,
      scaffold: `# Задача: {{task}}
solve <- function(data) {
  # TODO: реализация
  data
}

print(solve("пример данных"))`,
      extras: {
        stats: `# Описательная статистика и линейная регрессия на встроенных данных
data <- mtcars
print(summary(data[, c("mpg", "hp", "wt")]))

model <- lm(mpg ~ hp + wt, data = data)
print(summary(model))

# Прогноз для нового автомобиля
new_car <- data.frame(hp = 150, wt = 3.2)
print(predict(model, newdata = new_car, interval = "confidence"))`
      }
    },
    {
      id: '1c', name: '1С:Предприятие', ext: 'bsl', filename: 'Module.bsl', family: '1c', defaultTask: 'hello',
      hello: `Сообщить("Привет, мир!");`,
      fizzbuzz: `Для Счетчик = 1 По 100 Цикл
    Если Счетчик % 15 = 0 Тогда
        Сообщить("FizzBuzz");
    ИначеЕсли Счетчик % 3 = 0 Тогда
        Сообщить("Fizz");
    ИначеЕсли Счетчик % 5 = 0 Тогда
        Сообщить("Buzz");
    Иначе
        Сообщить(Счетчик);
    КонецЕсли;
КонецЦикла;`,
      scaffold: `// Задача: {{task}}
Функция Решить(Данные)
    // TODO: реализация
    Возврат Данные;
КонецФункции

Сообщить(Решить("пример данных"));`,
      extras: {}
    }
  ];

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function findLang(id) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].id === id) return LANGS[i];
    return LANGS[0];
  }

  function detectTask(text) {
    var t = String(text || '').toLowerCase();
    if (/fizz\s*buzz|fizzbuzz|физбаз|физзбаз/.test(t)) return 'fizzbuzz';
    if (/привет,?\s*мир|hello,?\s*world|перв(ая|ую)\s+программ/.test(t)) return 'hello';
    if (/калькулятор|calculator|арифмет/.test(t)) return 'calc';
    if (/сортир|sort|упорядоч/.test(t)) return 'sort';
    if (/фибоначч|fibonacci/.test(t)) return 'fib';
    if (/сервер|server/.test(t)) return 'server';
    if (/(^|\s)класс(\s|$)|(^|\s)class(\s|$)|ооп|объект/.test(t)) return 'class';
    if (/select\b|join\b|sql-?запрос|запрос к бд|создай таблиц|таблиц[ауы]\s+пользовател/.test(t)) return 'query';
    if (/статистик|регресс|анализ данных|датафрейм|mtcars/.test(t)) return 'stats';
    if (/резервн|backup|бэкап|поиск файлов|скан.*файл|скрипт.*копир/.test(t)) return 'backup';
    if (/todo|to-do|список дел|заметк|страниц|лендинг|сайт|портфолио|визитк|веб-?приложен/.test(t)) return 'page';
    if (/файл|file|читать.*запис|запис.*чит/.test(t)) return 'file';
    return null;
  }

  function resolveLabel(type, lang) {
    var labels = {
      hello: 'Hello World', fizzbuzz: 'FizzBuzz', calc: 'Калькулятор', sort: 'Сортировка массива',
      fib: 'Числа Фибоначчи', server: 'HTTP-сервер', class: 'Класс и объект', file: 'Работа с файлом',
      query: 'SQL-запрос', stats: 'Анализ данных', backup: 'Bash-скрипт', page: 'Веб-страница', skeleton: 'Заготовка'
    };
    return labels[type] || 'Код';
  }

  function generate(langId, taskText) {
    var lang = findLang(langId);
    var task = String(taskText || '').replace(/\s+/g, ' ').trim();
    var safeTask = task.replace(/[<>&]/g, '').slice(0, 110);
    var type = task ? detectTask(task) : (lang.defaultTask || 'hello');
    var code = null;
    var resolved = type;

    function applyTemplate(tpl) {
      return String(tpl).replace(/\{\{task\}\}/g, safeTask || 'реализовать функцию');
    }

    if (type === 'hello' && lang.hello) code = lang.hello;
    else if (type === 'fizzbuzz' && lang.fizzbuzz) code = lang.fizzbuzz;
    else if (lang.extras && typeof lang.extras[type] === 'function') code = lang.extras[type](safeTask);
    else if (lang.extras && lang.extras[type]) code = lang.extras[type];
    else if (type === 'page' && lang.id === 'html') code = HTML_PAGE('Мои задачи');
    if (code == null) {
      code = applyTemplate(typeof lang.scaffold === 'function' ? lang.scaffold(safeTask) : lang.scaffold);
      resolved = 'skeleton';
    }

    var note;
    if (resolved === 'skeleton') {
      note = 'Это стартовая заготовка на ' + lang.name + ' с местом под реализацию. Встроенный офлайн-генератор знает готовые шаблоны для типовых задач (Hello World, FizzBuzz, калькулятор, сортировка, Фибоначчи, сервер, файлы, классы, SQL, анализ данных, Bash-скрипт). Для произвольной логики подключите локальную модель Ollama в Настройках.';
    } else {
      note = 'Готовый пример на ' + lang.name + ' — «' + resolveLabel(resolved, lang) + '».';
    }

    return {
      code: code,
      filename: lang.filename,
      lang: lang.id,
      langName: lang.name,
      family: lang.family,
      run: lang.run || null,
      taskType: resolved,
      taskLabel: resolveLabel(resolved, lang),
      note: note,
      isSkeleton: resolved === 'skeleton'
    };
  }

  var TASK_PRESETS = [
    { id: 'hello', label: 'Hello World', prompt: 'Выведи «Привет, мир!»' },
    { id: 'fizzbuzz', label: 'FizzBuzz', prompt: 'FizzBuzz от 1 до 100' },
    { id: 'calc', label: 'Калькулятор', prompt: 'Калькулятор с базовыми операциями' },
    { id: 'sort', label: 'Сортировка', prompt: 'Отсортируй массив чисел по возрастанию' },
    { id: 'fib', label: 'Фибоначчи', prompt: 'Числа Фибоначчи до N' },
    { id: 'server', label: 'HTTP-сервер', prompt: 'Простой локальный HTTP-сервер' },
    { id: 'class', label: 'Класс', prompt: 'Класс Person с методом приветствия' },
    { id: 'file', label: 'Файл', prompt: 'Записать и прочитать текстовый файл' },
    { id: 'query', label: 'SQL-запрос', prompt: 'Создай таблицу пользователей и выборку' },
    { id: 'stats', label: 'Анализ данных', prompt: 'Описательная статистика и линейная регрессия' },
    { id: 'backup', label: 'Bash-скрипт', prompt: 'Скрипт резервного копирования файлов' },
    { id: 'page', label: 'Веб-страница', prompt: 'Список задач на HTML, CSS и JavaScript' }
  ];

  window.LuminaCode = {
    languages: LANGS.map(function (l) { return { id: l.id, name: l.name, ext: l.ext, filename: l.filename, run: l.run || null, family: l.family }; }),
    findLang: findLang,
    detectTask: detectTask,
    generate: generate,
    taskPresets: TASK_PRESETS
  };
})();
