(ns hotel-scoring-service.scoring)

;; =====================================================
;;  HotelBook — Silnik scoringowy (czysto funkcyjny)
;;  Żadna funkcja nie mutuje stanu. Wszystkie struktury
;;  są niemutowalne (mapy i wektory Clojure).
;; =====================================================

;; --- 1. Scoring po gwiazdkach (wyższe = lepiej) -------
(defn score-by-stars
  "Normalizuje gwiazdki do zakresu 0.0-1.0."
  [hotel]
  (/ (double (:stars hotel)) 5.0))

;; --- 2. Scoring po cenie (niższa = lepiej) ------------
(defn score-by-price
  "Zwraca 1.0 dla najtańszego, 0.0 dla najdroższego hotelu."
  [{:keys [min-price]} min-of-all max-of-all]
  (if (= min-of-all max-of-all)
    1.0
    (- 1.0 (/ (- min-price min-of-all)
              (- max-of-all min-of-all)))))

;; --- 3. Dopasowanie udogodnień (indeks Jaccarda) ------
(defn score-by-amenities
  "Miara Jaccarda między udogodnieniami hotelu a preferencjami."
  [hotel preferred-amenities]
  (if (empty? preferred-amenities)
    0.5 ;; brak preferencji = neutralny wynik
    (let [hotel-set (set (:amenities hotel))
          pref-set  (set preferred-amenities)
          intersect (count (filter hotel-set pref-set))
          union     (count (into hotel-set pref-set))]
      (if (zero? union) 0.0 (/ (double intersect) union)))))

;; --- 4. Popularność (liczba rezerwacji, znormalizowana)
(defn score-by-popularity
  "Normalizuje liczbę rezerwacji do zakresu 0.0–1.0 względem hotelu z max rezerwacjami."
  [{:keys [reservations-count]} max-reservations]
  (if (zero? max-reservations)
    0.0
    (/ (double reservations-count) max-reservations)))

;; --- 5. Bonus za miasto z historii użytkownika --------
(defn score-by-user-history
  "1.0 jeśli użytkownik bywał w tym mieście, 0.0 inaczej."
  [hotel user-cities]
  (if (contains? (set user-cities) (:city-id hotel))
    1.0 0.0))

;; =====================================================
;;  KOMBINACJA WYNIKÓW — funkcja wyższego rzędu
;; =====================================================
(def default-weights
  {:stars 0.25 :price 0.25 :amenities 0.20
   :popularity 0.15 :history 0.15})

(defn weighted-score
  "Funkcja wyższego rzędu — przyjmuje mapę {kryterium → fn}
   i mapę wag, zwraca ważoną sumę."
  [score-fns weights]
  (reduce-kv
    (fn [acc k f]
      (+ acc (* (get weights k 0) (f))))
    0.0
    score-fns))

;; =====================================================
;;  PIPELINE: map/filter/reduce
;; =====================================================
(defn- aggregate-stats
  "Zbiera min/max ceny i max popularności w jednym przejściu (reduce)."
  [hotels]
  (reduce
    (fn [acc h]
      (-> acc
          (update :min-price min (:min-price h))
          (update :max-price max (:min-price h))
          (update :max-res   max (:reservations-count h))))
    {:min-price Double/MAX_VALUE :max-price 0.0 :max-res 0}
    hotels))

(defn score-hotel
  "Oblicza pełny wynik dla jednego hotelu."
  [hotel {:keys [preferred-amenities user-cities weights]} stats]
  (let [fns {:stars      #(score-by-stars hotel)
             :price      #(score-by-price hotel (:min-price stats) (:max-price stats))
             :amenities  #(score-by-amenities hotel preferred-amenities)
             :popularity #(score-by-popularity hotel (:max-res stats))
             :history    #(score-by-user-history hotel user-cities)}]
    (assoc hotel :score (weighted-score fns (or weights default-weights)))))

;; --- REKURENCJA OGONOWA: sortowanie przez wstawianie --
(defn- insert-sorted
  "Wstawia hotel we właściwe miejsce posortowanej listy (krok sortowania przez wstawianie)."
  [sorted-list h]
  (loop [acc [] remaining sorted-list]
    (cond
      (empty? remaining)                          (conj acc h)
      (> (:score h) (:score (first remaining)))   (into (conj acc h) remaining)
      :else                                       (recur (conj acc (first remaining))
                                                         (rest remaining)))))

(defn sort-by-score-tail-rec
  "Sortuje hotele malejąco po :score używając rekurencji ogonowej (loop/recur)."
  [hotels]
  (loop [sorted [] remaining hotels]
    (if (empty? remaining)
      sorted
      (recur (insert-sorted sorted (first remaining))
             (rest remaining)))))

;; =====================================================
;;  GŁÓWNA FUNKCJA — rekomendacje
;; =====================================================
(defn recommend
  "Zwraca top-N hoteli posortowanych malejąco po wyniku."
  [hotels preferences top-n]
  (let [stats  (aggregate-stats hotels)
        scored (map #(score-hotel % preferences stats) hotels)  ;; MAP
        valid  (filter #(pos? (:score %)) scored)               ;; FILTER
        sorted (sort-by-score-tail-rec valid)]                  ;; REKURENCJA
    (take top-n sorted)))