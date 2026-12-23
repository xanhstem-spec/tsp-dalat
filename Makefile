.PHONY: all quick test demo clean
all:            ## Tái tạo toàn bộ kết quả
	python run_all.py
quick:
	python run_all.py --quick
test:
	python -m unittest discover -s tests -v
demo:
	python demo.py
clean:
	rm -rf results/*.csv results/*.txt results/*.json figures/*.png
